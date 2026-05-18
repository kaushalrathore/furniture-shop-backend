import { Router } from 'express';

import { openApiDocument } from '@/common/docs/openapi';

const swaggerHtml = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Furniture Ecommerce API Docs</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      SwaggerUIBundle({
        url: '/docs/openapi.json',
        dom_id: '#swagger-ui'
      });
    </script>
  </body>
</html>`;

export const docsRouter = Router();

docsRouter.get('/', (_req, res) => {
  res.type('html').send(swaggerHtml);
});

docsRouter.get('/openapi.json', (_req, res) => {
  res.json(openApiDocument);
});
