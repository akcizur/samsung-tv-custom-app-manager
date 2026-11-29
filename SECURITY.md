# Security policy

## Supported scope

Security reports are welcome for the local Node.js manager, its file handling, command execution, package parsing and public website.

## Reporting

Please do not publish secrets or exploitable details in a public issue. Use GitHub's private vulnerability reporting feature for this repository when available, or contact the maintainer through the GitHub profile.

Include the affected version, operating system, reproduction steps and impact. Redact TV serial numbers, MAC addresses, IP addresses, certificate details and personal data.

## Security expectations

- Keep the local API bound to `127.0.0.1`.
- Validate file paths and user input on the server.
- Never interpolate untrusted values into shell command strings.
- Never commit certificate/private-key material or local configuration.
- The public Pages website must remain static and must not expose the local manager API.
