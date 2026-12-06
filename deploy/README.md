# Deployment automation

This directory prepares the DigitalOcean technical-beta topology:

- control plane: `<control-plane-id>`;
- game server: `<game-server-ip>`;
- public domains: not configured yet.

Do not run the bootstrap scripts until SSH-key access is confirmed and `OPERATOR_IP` is set to the
operator's real public address.

Start here:

1. [Control-plane guide](control-plane/README.md)
2. [Game-server guide](game-server/README.md)
3. [Deployment section in PLAN.md](../PLAN.md)

The scripts validate rather than bypass readiness. They do not claim that Phase 6 payments, Phase 7
500 CCU/load/isolation certification, or regional compliance have passed.
