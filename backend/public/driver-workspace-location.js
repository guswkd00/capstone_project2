(() => {
  "use strict";

  function init() {
    const start = document.getElementById("share-gps-btn");
    const stop = document.getElementById("stop-gps-btn");
    const status = document.getElementById("gps-status-text");

    if (!start || !stop || !status) return;

    status.dataset.gpsState = "off";

    let sharingToken = null;
    let watch = null;
    let busy = false;
    let lastSent = 0;
    let generation = 0;
    let controller = null;
    let lastPosition = 0;

    function setStatus(state, message) {
      status.dataset.gpsState = state;
      status.textContent = message;
    }

    async function stopOnServer(token) {
      if (!token) return;

      const stopGeneration = generation;

      try {
        const response = await fetch(
          "/api/driver/location/sharing",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              enabled: false,
              sharing_token: token,
            }),
            keepalive: true,
            signal: AbortSignal.timeout(10000),
          }
        );

        if (!response.ok) {
          throw new Error(
            "Server stop was not confirmed."
          );
        }
      } catch {
        if (
          generation === stopGeneration &&
          sharingToken === null &&
          status.dataset.gpsState === "off"
        ) {
          setStatus(
            "off",
            "GPS stopped on this device. " +
              "Server stop could not be confirmed; " +
              "the live marker will expire automatically."
          );
        }
      }
    }

    function end() {
      generation++;

      const token = sharingToken;
      sharingToken = null;

      status.dataset.gpsState = "off";

      void stopOnServer(token);

      if (watch !== null) {
        navigator.geolocation.clearWatch(watch);
      }

      watch = null;
      lastPosition = 0;
      lastSent = 0;

      controller?.abort();
      controller = null;

      start.disabled = false;
      stop.disabled = true;
    }

    function failure(error, session) {
      if (session !== generation) return;

      const labels = {
        1:
          "Location permission denied. " +
          "Allow location in your browser settings.",
        2:
          "Position unavailable. " +
          "Waiting for a new GPS reading.",
        3:
          "GPS timed out. " +
          "Waiting for a new reading.",
      };

      const message =
        labels[error.code] ||
        error.message ||
        "GPS is unavailable.";

      if (error.code === 1) {
        end();
        setStatus("error", message);
        return;
      }

      setStatus("stale", message);
    }

    start.addEventListener("click", async () => {
      if (watch !== null || start.disabled) return;

      if (
        !window.isSecureContext ||
        !navigator.geolocation
      ) {
        setStatus(
          "error",
          "GPS requires HTTPS and a supported browser."
        );
        return;
      }

      const session = ++generation;

      start.disabled = true;
      stop.disabled = false;
      lastPosition = 0;

      setStatus(
        "connecting",
        "Waiting for GPS permission and a current position..."
      );

      try {
        const response = await fetch(
          "/api/driver/location/sharing",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              enabled: true,
            }),
            signal: AbortSignal.timeout(10000),
          }
        );

        const data =
          (await response.json().catch(() => null)) || {};

        if (
          !response.ok ||
          typeof data.sharing_token !== "string" ||
          !/^[a-f0-9]{64}$/.test(data.sharing_token)
        ) {
          throw new Error(
            data.message || "Unable to enable sharing."
          );
        }

        if (session !== generation) {
          void stopOnServer(data.sharing_token);
          return;
        }

        sharingToken = data.sharing_token;
        lastSent = 0;
      } catch (error) {
        if (session === generation) {
          end();
          setStatus(
            "error",
            error.message || "Unable to enable sharing."
          );
        }

        return;
      }

      watch = navigator.geolocation.watchPosition(
        async position => {
          if (session !== generation || busy) return;

          if (
            !Number.isFinite(position.timestamp) ||
            Date.now() - position.timestamp > 60000
          ) {
            setStatus(
              "stale",
              "GPS reading is stale. " +
                "Waiting for a current position."
            );
            return;
          }

          lastPosition = position.timestamp;

          if (Date.now() - lastSent < 15000) return;

          busy = true;
          lastSent = Date.now();

          const requestController = new AbortController();
          controller = requestController;

          const timeout = setTimeout(
            () => requestController.abort(),
            12000
          );

          try {
            const response = await fetch(
              "/api/driver/location",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                signal: requestController.signal,
                body: JSON.stringify({
                  latitude: position.coords.latitude,
                  longitude: position.coords.longitude,
                  accuracy_m: position.coords.accuracy,
                  captured_at: position.timestamp,
                  sharing_token: sharingToken,
                }),
              }
            );

            const data =
              (await response.json().catch(() => null)) || {};

            if (session !== generation) return;

            if (response.status === 401) {
              end();

              setStatus(
                "error",
                "Session ended. Please sign in again."
              );
              return;
            }

            if (response.status === 403) {
              end();

              setStatus(
                "error",
                data.message ||
                  "GPS sharing session ended. Start Share GPS again."
              );
              return;
            }

            if (!response.ok) {
              throw new Error(
                data.message || "Unable to save GPS."
              );
            }

            const updatedAt = new Date(data.updated_at);

            if (!Number.isFinite(updatedAt.getTime())) {
              throw new Error("Invalid GPS save response.");
            }

            setStatus(
              "live",
              "GPS saved: " +
                `${position.coords.latitude.toFixed(5)}, ` +
                `${position.coords.longitude.toFixed(5)} · ` +
                `±${Math.round(position.coords.accuracy)} m · ` +
                updatedAt.toLocaleTimeString()
            );

            document.dispatchEvent(
              new CustomEvent("driver:location-updated", {
                detail: {
                  latitude: position.coords.latitude,
                  longitude: position.coords.longitude,
                  accuracy_m: position.coords.accuracy,
                  captured_at: position.timestamp,
                },
              })
            );
          } catch (error) {
            if (session === generation) {
              setStatus(
                "error",
                `${error.message || "Unable to save GPS"}. ` +
                  "Will retry on the next GPS update."
              );
            }
          } finally {
            clearTimeout(timeout);

            if (controller === requestController) {
              controller = null;
            }

            busy = false;
          }
        },
        error => failure(error, session),
        {
          enableHighAccuracy: true,
          maximumAge: 10000,
          timeout: 15000,
        }
      );
    });

    stop.addEventListener("click", () => {
      end();

      setStatus(
        "off",
        "Sharing stopped. The last saved position " +
          "is retained; it is not live GPS."
      );
    });

    setInterval(() => {
      if (
        watch !== null &&
        lastPosition &&
        Date.now() - lastPosition > 60000
      ) {
        setStatus(
          "stale",
          "GPS position is stale. " +
            "Waiting for a new reading."
        );
      }
    }, 15000);

    window.addEventListener("pagehide", () => {
      end();

      setStatus(
        "off",
        "Sharing stopped. Start Share GPS to resume."
      );
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      init,
      { once: true }
    );
  } else {
    init();
  }
})();
