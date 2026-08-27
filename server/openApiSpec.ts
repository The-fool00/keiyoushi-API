export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Yomori Manga API',
    version: 'v1',
    description: `Production-ready REST API for Keiyoushi manga extension catalogs, source inspection, and live system telemetry.
    
### Key Features
* **Full Keiyoushi Repository Index**: 1,300+ manga source extensions indexed with real-time query support.
* **Search & Filter**: Query extensions and sources with \`/v1/sources?search=asura\`, language filtering, and NSFW tags.
* **Live System Telemetry**: Full system health, uptime, CPU cores, memory, and disk usage via \`/status\`.
* **Direct Kotlin Source Inspector**: Direct resolution to upstream Kotlin (\`.kt\`) source files on GitHub.`,
    contact: {
      name: 'Yomori Manga API Team',
      url: 'https://github.com/keiyoushi/extensions',
    },
    license: {
      name: 'Apache-2.0',
      url: 'https://www.apache.org/licenses/LICENSE-2.0.html',
    },
  },
  servers: [
    {
      url: '/',
      description: 'Current Environment Server',
    },
  ],
  tags: [
    {
      name: 'Sources & Extensions',
      description: 'Search, retrieve, and inspect manga extension catalogs and source code',
    },
    {
      name: 'System Telemetry',
      description: 'Real-time server metrics, CPU/RAM/Disk telemetry, and runtime diagnostics',
    },
  ],
  paths: {
    '/v1/sources': {
      get: {
        tags: ['Sources & Extensions'],
        summary: 'List and search all manga sources & extensions',
        description: 'Returns a comprehensive list of all indexed manga sources. Supports full-text search, language filtering, and plain-text output mode.',
        operationId: 'getSourcesV1',
        parameters: [
          {
            name: 'search',
            in: 'query',
            description: 'Search term to match against extension name, package ID, source name, or website URL (e.g. `asura`, `mangadex`, `comick`)',
            required: false,
            schema: {
              type: 'string',
              example: 'asura',
            },
          },
          {
            name: 'lang',
            in: 'query',
            description: 'Filter by source language code (e.g. `en`, `all`, `es`, `fr`, `ja`, `ko`)',
            required: false,
            schema: {
              type: 'string',
              example: 'en',
            },
          },
          {
            name: 'nsfw',
            in: 'query',
            description: 'Filter by NSFW status (`true` for adult content, `false` for safe content)',
            required: false,
            schema: {
              type: 'boolean',
              example: false,
            },
          },
          {
            name: 'format',
            in: 'query',
            description: 'Set to `text` for line-by-line formatted plain text report',
            required: false,
            schema: {
              type: 'string',
              enum: ['json', 'text'],
              default: 'json',
            },
          },
        ],
        responses: {
          '200': {
            description: 'Successful query response',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/SourcesListResponse',
                },
              },
              'text/plain': {
                schema: {
                  type: 'string',
                  example: `Asura Scans
eu.kanade.tachiyomi.extension.en.asurascans
Version
1.6.67
Language
en
https://raw.githubusercontent.com/keiyoushi/extensions-source/main/src/en/asurascans/src/eu/kanade/tachiyomi/extension/en/asurascans/AsuraScans.kt
NSFW Rating
No (Safe)
Registered Manga Sources:
  Asura Scans [EN]
  https://asurascans.com`,
                },
              },
            },
          },
        },
      },
    },
    '/v1/source/{id}': {
      get: {
        tags: ['Sources & Extensions'],
        summary: 'Get extension details by ID or package identifier',
        description: 'Retrieves complete metadata for a specific manga extension source including package, version, language, Kotlin source link, NSFW rating, and registered sources.',
        operationId: 'getSourceByIdV1',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            description: 'Package identifier (e.g. `eu.kanade.tachiyomi.extension.en.asurascans`) or short source ID (e.g. `asurascans`, `mangadex`)',
            schema: {
              type: 'string',
              example: 'asurascans',
            },
          },
          {
            name: 'format',
            in: 'query',
            description: 'Set to `text` for plain text format output',
            required: false,
            schema: {
              type: 'string',
              enum: ['json', 'text'],
            },
          },
        ],
        responses: {
          '200': {
            description: 'Source metadata details',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/SourceItem',
                },
              },
              'text/plain': {
                schema: {
                  type: 'string',
                },
              },
            },
          },
          '404': {
            description: 'Source not found',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ErrorResponse',
                },
              },
            },
          },
        },
      },
    },
    '/api/extension/source-code': {
      get: {
        tags: ['Sources & Extensions'],
        summary: 'Fetch Kotlin source code (.kt) for an extension',
        description: 'Retrieves the raw Kotlin source file directly from the Keiyoushi GitHub repository.',
        operationId: 'getExtensionSourceCode',
        parameters: [
          {
            name: 'pkg',
            in: 'query',
            required: false,
            description: 'Extension package ID (e.g. `eu.kanade.tachiyomi.extension.en.asurascans`)',
            schema: {
              type: 'string',
              example: 'eu.kanade.tachiyomi.extension.en.asurascans',
            },
          },
          {
            name: 'url',
            in: 'query',
            required: false,
            description: 'Direct GitHub Raw Kotlin URL',
            schema: {
              type: 'string',
            },
          },
        ],
        responses: {
          '200': {
            description: 'Kotlin source code file content',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    url: { type: 'string' },
                    code: { type: 'string' },
                    isFallback: { type: 'boolean' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/status': {
      get: {
        tags: ['System Telemetry'],
        summary: 'Get live system health, CPU, RAM, Disk, and Uptime telemetry',
        description: 'Returns real-time system metrics including VPS uptime, process uptime, CPU load average & cores, RAM utilization, and Disk partition usage.',
        operationId: 'getSystemStatus',
        parameters: [
          {
            name: 'format',
            in: 'query',
            description: 'Set to `text` for plain text format output',
            required: false,
            schema: {
              type: 'string',
              enum: ['json', 'text'],
            },
          },
        ],
        responses: {
          '200': {
            description: 'Live system telemetry & health status',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ServerStatusResponse',
                },
              },
              'text/plain': {
                schema: {
                  type: 'string',
                  example: 'STATUS: ONLINE\nSERVICE: Yomori Manga API (v1)\nUPTIME: process=5985s, vps=60580s\nCPU: 2 cores\nRAM: 0.44GB / 1.86GB (23.84%)\nDISK: 2.81GB / 27.95GB (10.05%)',
                },
              },
            },
          },
        },
      },
    },
    '/api/health': {
      get: {
        tags: ['System Telemetry'],
        summary: 'Health check endpoint',
        description: 'Returns service online status and timestamp.',
        operationId: 'getHealthCheck',
        responses: {
          '200': {
            description: 'Service is healthy',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'online' },
                    service: { type: 'string', example: 'Yomori Manga API' },
                    version: { type: 'string', example: 'v1' },
                    timestamp: { type: 'string', format: 'date-time' },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      SourcesListResponse: {
        type: 'object',
        properties: {
          total: { type: 'integer', example: 1350 },
          query: { type: 'string', example: 'asura' },
          sources: {
            type: 'array',
            items: {
              $ref: '#/components/schemas/SourceItem',
            },
          },
        },
      },
      SourceItem: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'eu.kanade.tachiyomi.extension.en.asurascans' },
          name: { type: 'string', example: 'Asura Scans' },
          pkg: { type: 'string', example: 'eu.kanade.tachiyomi.extension.en.asurascans' },
          version: { type: 'string', example: '1.6.67' },
          lang: { type: 'string', example: 'en' },
          apk: { type: 'string', example: 'https://raw.githubusercontent.com/keiyoushi/extensions/repo/apk/asurascans.apk' },
          icon: { type: 'string', example: 'https://raw.githubusercontent.com/keiyoushi/extensions/repo/icon/eu.kanade.tachiyomi.extension.en.asurascans.png' },
          sourceCodeUrl: {
            type: 'string',
            example: 'https://raw.githubusercontent.com/keiyoushi/extensions-source/main/src/en/asurascans/src/eu/kanade/tachiyomi/extension/en/asurascans/AsuraScans.kt',
          },
          githubUrl: {
            type: 'string',
            example: 'https://github.com/keiyoushi/extensions-source/tree/main/src/en/asurascans',
          },
          nsfwRating: { type: 'string', example: 'No (Safe)' },
          isNsfw: { type: 'boolean', example: false },
          registeredSources: {
            type: 'array',
            items: {
              $ref: '#/components/schemas/RegisteredSource',
            },
          },
          sources: {
            type: 'array',
            items: {
              $ref: '#/components/schemas/RegisteredSource',
            },
          },
        },
      },
      RegisteredSource: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'asurascans' },
          name: { type: 'string', example: 'Asura Scans [EN]' },
          lang: { type: 'string', example: 'en' },
          baseUrl: { type: 'string', example: 'https://asurascans.com' },
        },
      },
      ServerStatusResponse: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'online' },
          service: { type: 'string', example: 'Yomori Manga API' },
          version: { type: 'string', example: 'v1' },
          build_id: { type: 'string', example: 'liacaieha5b2026-08-27T20:55:55.494Z' },
          timestamp: { type: 'string', format: 'date-time' },
          uptime: {
            type: 'object',
            properties: {
              process_seconds: { type: 'number', example: 5985 },
              vps_seconds: { type: 'number', example: 60580 },
            },
          },
          cpu: {
            type: 'object',
            properties: {
              cores: { type: 'number', example: 2 },
              load_average: {
                type: 'array',
                items: { type: 'number' },
                example: [0, 0.01, 0],
              },
            },
          },
          ram: {
            type: 'object',
            properties: {
              total_gb: { type: 'number', example: 1.86 },
              free_gb: { type: 'number', example: 1.42 },
              used_gb: { type: 'number', example: 0.44 },
              used_percent: { type: 'number', example: 23.84 },
            },
          },
          disk: {
            type: 'object',
            properties: {
              total_gb: { type: 'number', example: 27.95 },
              free_gb: { type: 'number', example: 25.14 },
              used_gb: { type: 'number', example: 2.81 },
              used_percent: { type: 'number', example: 10.05 },
            },
          },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          error: { type: 'string', example: 'Resource not found' },
        },
      },
    },
  },
};
