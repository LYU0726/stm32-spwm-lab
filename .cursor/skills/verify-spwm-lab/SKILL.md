---
name: verify-spwm-lab
description: Drive the local STM32 SPWM 光轨 web lab with Playwright for regression, release and evidence review.
---
## Launch
From Lab on Windows with Chrome and Node 26, install playwright as a development dependency or expose the bundled package via NODE_PATH. Run `node tests/drive.cjs resume`. It starts `node server.cjs` with SPWM_HOME set to a unique temporary directory and PORT=0. No user data, account, network service or device is needed. A READY line identifies the ephemeral address. Require the 波形实验室 heading before driving.
## Doctor
`node tests/drive.cjs doctor` starts a disposable process and GETs /health. Require the child PID, matching run directory tag and version, plus a usable UI. Every drive performs this check on its own instance. Never attach to a running student session.
## Drive
Read features/README.md. Run `node tests/drive.cjs all` for the combined run. Use getByRole with exact button names and getByLabel for inputs. Block non-loopback network. Inspect the first missing action in the trace before retrying.
## Evidence
The default is ../Proof/<timestamp>-<journey>. Keep action logs, ARIA, screenshots and browser errors. A mutation requires a second view or reopened file. No internal setters, invented measurements, credential dumps or hardware connected in an automated run. Do not equate replay with hardware.
## Cleanup
The harness closes its Chrome, terminates only its child and removes its unique data tree in finally. Confirm retained PNGs and log after exit. If interrupted check PID and directory against the run log before manual cleanup.
## Helpers
Run `node --test tests/math.mjs tests/serial.mjs tests/boundary.mjs tests/services.cjs` for independent numeric, compiler, frame and consent checks. Run `node tests/firmware.cjs` and `node tests/firmware-model.cjs` for ARM headers and 7200 C comparison points. Rebuild only with `node firmware/build.cjs` from Lab. No test sends serial commands or uses a paid endpoint.

`node tests/drive.cjs doctor`, `node tests/drive.cjs all` and the named recipes below the feature index run from Lab. Exit 1 requires review.