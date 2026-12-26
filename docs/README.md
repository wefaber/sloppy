# sloppy · docs

- [../README.md](../README.md): qué hace y cómo se corre.
- [../DESIGN.md](../DESIGN.md): tema, pantalla y estados.
- [deploy.md](deploy.md): slop.wefaber.net, blue/green, setup único del VPS, rollback.
- [security.md](security.md): revisión de seguridad (SSRF, límites, headers, privacidad).
- [adr/](adr): 0001 el análisis vive en el kit · 0002 API HTTP plana en vez de GraphQL · 0003 reporte de diseños (región en vez de línea, miniaturas inline) · 0004 los textos se analizan en el server y no se guardan.
- Contrato del JSON: `src/lib/pack.ts` acá y `packages/slop/src/report-json.ts` en el kit.
