#!/usr/bin/env node

/**
 * Aidoo MCP Server
 * MCP Server for Aidoo Fitness Studio Management API
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import { AidooClient } from './aidoo-client.js';

// Environment variables for configuration
const AIDOO_API_KEY = process.env.AIDOO_API_KEY;
const AIDOO_BASE_URL = process.env.AIDOO_BASE_URL || 'https://api.aidoo-online.de:10015';
const AIDOO_GYM_ID = process.env.AIDOO_GYM_ID;

if (!AIDOO_API_KEY) {
  console.error('Error: AIDOO_API_KEY environment variable is required');
  process.exit(1);
}

const aidooClient = new AidooClient({
  apiKey: AIDOO_API_KEY,
  baseUrl: AIDOO_BASE_URL,
  gymId: AIDOO_GYM_ID,
});

// Tool definitions
const tools: Tool[] = [
  // ==================== MEMBERS ====================
  {
    name: 'aidoo_list_members',
    description: 'Liste alle Mitglieder auf oder filtere nach Kriterien. Kann mit Extensions erweitert werden um verknüpfte Daten (Verträge, etc.) einzuschließen.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Mitglieds-ID' },
        email: { type: 'string', description: 'E-Mail-Adresse' },
        firstname: { type: 'string', description: 'Vorname' },
        lastname: { type: 'string', description: 'Nachname' },
        status: { type: 'string', description: 'Mitgliedsstatus' },
        limit: { type: 'number', description: 'Maximale Anzahl Ergebnisse (max 100)', default: 100 },
        offset: { type: 'number', description: 'Offset für Paging', default: 0 },
        extensions: {
          type: 'array',
          items: { type: 'string' },
          description: 'Verknüpfte Daten einschließen, z.B. ["contracts", "bookings"]',
        },
      },
    },
  },
  {
    name: 'aidoo_get_member',
    description: 'Rufe Details eines einzelnen Mitglieds ab.',
    inputSchema: {
      type: 'object',
      properties: {
        member_id: { type: 'string', description: 'Mitglieds-ID' },
        extensions: {
          type: 'array',
          items: { type: 'string' },
          description: 'Verknüpfte Daten einschließen, z.B. ["contracts", "bookings"]',
        },
      },
      required: ['member_id'],
    },
  },
  {
    name: 'aidoo_create_member',
    description: 'Erstelle ein neues Mitglied im System.',
    inputSchema: {
      type: 'object',
      properties: {
        firstname: { type: 'string', description: 'Vorname' },
        lastname: { type: 'string', description: 'Nachname' },
        email: { type: 'string', description: 'E-Mail-Adresse' },
        phone: { type: 'string', description: 'Telefonnummer' },
        street: { type: 'string', description: 'Straße und Hausnummer' },
        zip: { type: 'string', description: 'Postleitzahl' },
        city: { type: 'string', description: 'Stadt' },
        birthday: { type: 'string', description: 'Geburtsdatum (YYYY-MM-DD)' },
        gender: { type: 'string', enum: ['m', 'f', 'd'], description: 'Geschlecht' },
      },
      required: ['firstname', 'lastname'],
    },
  },
  {
    name: 'aidoo_update_member',
    description: 'Aktualisiere ein bestehendes Mitglied.',
    inputSchema: {
      type: 'object',
      properties: {
        member_id: { type: 'string', description: 'Mitglieds-ID' },
        firstname: { type: 'string', description: 'Vorname' },
        lastname: { type: 'string', description: 'Nachname' },
        email: { type: 'string', description: 'E-Mail-Adresse' },
        phone: { type: 'string', description: 'Telefonnummer' },
        street: { type: 'string', description: 'Straße und Hausnummer' },
        zip: { type: 'string', description: 'Postleitzahl' },
        city: { type: 'string', description: 'Stadt' },
      },
      required: ['member_id'],
    },
  },

  // ==================== CONTRACTS ====================
  {
    name: 'aidoo_list_contracts',
    description: 'Liste alle Verträge auf oder filtere nach Kriterien.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Vertrags-ID' },
        member_id: { type: 'string', description: 'Mitglieds-ID' },
        status: { type: 'string', description: 'Vertragsstatus' },
        min_end_date: { type: 'string', description: 'Minimales Enddatum (YYYY-MM-DD)' },
        max_end_date: { type: 'string', description: 'Maximales Enddatum (YYYY-MM-DD)' },
        limit: { type: 'number', description: 'Maximale Anzahl Ergebnisse', default: 100 },
        offset: { type: 'number', description: 'Offset für Paging', default: 0 },
        extensions: {
          type: 'array',
          items: { type: 'string' },
          description: 'Verknüpfte Daten einschließen, z.B. ["member"]',
        },
      },
    },
  },
  {
    name: 'aidoo_get_contract',
    description: 'Rufe Details eines einzelnen Vertrags ab.',
    inputSchema: {
      type: 'object',
      properties: {
        contract_id: { type: 'string', description: 'Vertrags-ID' },
        extensions: {
          type: 'array',
          items: { type: 'string' },
          description: 'Verknüpfte Daten einschließen',
        },
      },
      required: ['contract_id'],
    },
  },
  {
    name: 'aidoo_get_expiring_contracts',
    description: 'Finde alle Verträge die in einem bestimmten Zeitraum auslaufen.',
    inputSchema: {
      type: 'object',
      properties: {
        min_end_date: { type: 'string', description: 'Start des Zeitraums (YYYY-MM-DD)' },
        max_end_date: { type: 'string', description: 'Ende des Zeitraums (YYYY-MM-DD)' },
        limit: { type: 'number', description: 'Maximale Anzahl Ergebnisse', default: 100 },
        offset: { type: 'number', description: 'Offset für Paging', default: 0 },
      },
      required: ['min_end_date', 'max_end_date'],
    },
  },

  // ==================== CLASSES ====================
  {
    name: 'aidoo_list_classes',
    description: 'Liste alle Kurse auf oder filtere nach Kriterien.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Kurs-ID' },
        min_begin: { type: 'string', description: 'Minimales Startdatum (YYYY-MM-DD)' },
        max_begin: { type: 'string', description: 'Maximales Startdatum (YYYY-MM-DD)' },
        trainer_id: { type: 'string', description: 'Trainer-ID' },
        room_id: { type: 'string', description: 'Raum-ID' },
        limit: { type: 'number', description: 'Maximale Anzahl Ergebnisse', default: 100 },
        offset: { type: 'number', description: 'Offset für Paging', default: 0 },
        extensions: {
          type: 'array',
          items: { type: 'string' },
          description: 'Verknüpfte Daten einschließen, z.B. ["trainer", "room", "bookings"]',
        },
      },
    },
  },
  {
    name: 'aidoo_get_class',
    description: 'Rufe Details eines einzelnen Kurses ab.',
    inputSchema: {
      type: 'object',
      properties: {
        class_id: { type: 'string', description: 'Kurs-ID' },
        extensions: {
          type: 'array',
          items: { type: 'string' },
          description: 'Verknüpfte Daten einschließen',
        },
      },
      required: ['class_id'],
    },
  },
  {
    name: 'aidoo_get_schedule',
    description: 'Rufe den Kursplan für einen bestimmten Zeitraum ab.',
    inputSchema: {
      type: 'object',
      properties: {
        start_date: { type: 'string', description: 'Startdatum (YYYY-MM-DD)' },
        end_date: { type: 'string', description: 'Enddatum (YYYY-MM-DD)' },
        limit: { type: 'number', description: 'Maximale Anzahl Ergebnisse', default: 100 },
        offset: { type: 'number', description: 'Offset für Paging', default: 0 },
      },
      required: ['start_date', 'end_date'],
    },
  },

  // ==================== BOOKINGS ====================
  {
    name: 'aidoo_list_bookings',
    description: 'Liste alle Buchungen auf oder filtere nach Kriterien.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Buchungs-ID' },
        member_id: { type: 'string', description: 'Mitglieds-ID' },
        class_id: { type: 'string', description: 'Kurs-ID' },
        min_date: { type: 'string', description: 'Minimales Datum (YYYY-MM-DD)' },
        max_date: { type: 'string', description: 'Maximales Datum (YYYY-MM-DD)' },
        limit: { type: 'number', description: 'Maximale Anzahl Ergebnisse', default: 100 },
        offset: { type: 'number', description: 'Offset für Paging', default: 0 },
        extensions: {
          type: 'array',
          items: { type: 'string' },
          description: 'Verknüpfte Daten einschließen, z.B. ["member", "class"]',
        },
      },
    },
  },
  {
    name: 'aidoo_get_member_bookings',
    description: 'Rufe alle Buchungen eines bestimmten Mitglieds ab.',
    inputSchema: {
      type: 'object',
      properties: {
        member_id: { type: 'string', description: 'Mitglieds-ID' },
        limit: { type: 'number', description: 'Maximale Anzahl Ergebnisse', default: 100 },
        offset: { type: 'number', description: 'Offset für Paging', default: 0 },
      },
      required: ['member_id'],
    },
  },
  {
    name: 'aidoo_create_booking',
    description: 'Erstelle eine neue Kursbuchung für ein Mitglied.',
    inputSchema: {
      type: 'object',
      properties: {
        member_id: { type: 'string', description: 'Mitglieds-ID' },
        class_id: { type: 'string', description: 'Kurs-ID' },
      },
      required: ['member_id', 'class_id'],
    },
  },
  {
    name: 'aidoo_cancel_booking',
    description: 'Storniere eine bestehende Buchung.',
    inputSchema: {
      type: 'object',
      properties: {
        booking_id: { type: 'string', description: 'Buchungs-ID' },
      },
      required: ['booking_id'],
    },
  },

  // ==================== GYMS ====================
  {
    name: 'aidoo_list_gyms',
    description: 'Liste alle Studios auf.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Maximale Anzahl Ergebnisse', default: 100 },
        offset: { type: 'number', description: 'Offset für Paging', default: 0 },
      },
    },
  },
  {
    name: 'aidoo_get_gym',
    description: 'Rufe Details eines Studios ab.',
    inputSchema: {
      type: 'object',
      properties: {
        gym_id: { type: 'string', description: 'Studio-ID' },
      },
      required: ['gym_id'],
    },
  },

  // ==================== TRAINERS ====================
  {
    name: 'aidoo_list_trainers',
    description: 'Liste alle Trainer auf.',
    inputSchema: {
      type: 'object',
      properties: {
        class_attendee_id: { type: 'string', description: 'Finde Trainer deren Kurse ein bestimmtes Mitglied besucht hat' },
        limit: { type: 'number', description: 'Maximale Anzahl Ergebnisse', default: 100 },
        offset: { type: 'number', description: 'Offset für Paging', default: 0 },
      },
    },
  },
  {
    name: 'aidoo_get_trainer',
    description: 'Rufe Details eines Trainers ab.',
    inputSchema: {
      type: 'object',
      properties: {
        trainer_id: { type: 'string', description: 'Trainer-ID' },
      },
      required: ['trainer_id'],
    },
  },

  // ==================== CHECK-INS ====================
  {
    name: 'aidoo_list_checkins',
    description: 'Liste alle Check-ins auf oder filtere nach Kriterien.',
    inputSchema: {
      type: 'object',
      properties: {
        member_id: { type: 'string', description: 'Mitglieds-ID' },
        min_date: { type: 'string', description: 'Minimales Datum (YYYY-MM-DD)' },
        max_date: { type: 'string', description: 'Maximales Datum (YYYY-MM-DD)' },
        limit: { type: 'number', description: 'Maximale Anzahl Ergebnisse', default: 100 },
        offset: { type: 'number', description: 'Offset für Paging', default: 0 },
      },
    },
  },
  {
    name: 'aidoo_create_checkin',
    description: 'Erstelle einen Check-in für ein Mitglied.',
    inputSchema: {
      type: 'object',
      properties: {
        member_id: { type: 'string', description: 'Mitglieds-ID' },
      },
      required: ['member_id'],
    },
  },

  // ==================== WEBHOOKS ====================
  {
    name: 'aidoo_list_webhooks',
    description: 'Liste alle registrierten Webhooks auf.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'aidoo_create_webhook',
    description: 'Erstelle einen neuen Webhook um über Änderungen benachrichtigt zu werden.',
    inputSchema: {
      type: 'object',
      properties: {
        entity_name: {
          type: 'string',
          enum: ['member', 'contract', 'class', 'booking', 'checkin'],
          description: 'Entität die beobachtet werden soll',
        },
        observer_name: { type: 'string', description: 'Name des Observers (Ihre Identifikation)' },
        webhook_url: { type: 'string', description: 'URL an die Benachrichtigungen gesendet werden' },
        webhook_api_key: { type: 'string', description: 'Optional: API Key für Authentifizierung am Webhook-Endpoint' },
        interval_seconds: { type: 'number', description: 'Polling-Intervall in Sekunden', default: 10 },
        extensions: {
          type: 'array',
          items: { type: 'string' },
          description: 'Verknüpfte Daten die bei Änderungen mitgesendet werden sollen',
        },
      },
      required: ['entity_name', 'observer_name', 'webhook_url'],
    },
  },
  {
    name: 'aidoo_delete_webhook',
    description: 'Lösche einen registrierten Webhook.',
    inputSchema: {
      type: 'object',
      properties: {
        webhook_id: { type: 'string', description: 'Webhook-ID' },
      },
      required: ['webhook_id'],
    },
  },

  // ==================== STATISTICS ====================
  {
    name: 'aidoo_get_member_statistics',
    description: 'Rufe Statistiken für ein Mitglied ab (Besuche, Kurse, etc.).',
    inputSchema: {
      type: 'object',
      properties: {
        member_id: { type: 'string', description: 'Mitglieds-ID' },
      },
      required: ['member_id'],
    },
  },
  {
    name: 'aidoo_get_gym_statistics',
    description: 'Rufe Statistiken für ein Studio ab.',
    inputSchema: {
      type: 'object',
      properties: {
        gym_id: { type: 'string', description: 'Studio-ID (optional, nutzt Standard-Gym wenn nicht angegeben)' },
      },
    },
  },
];

// Create server
const server = new Server(
  {
    name: 'aidoo-mcp-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Handle list tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    let result: unknown;

    switch (name) {
      // ==================== MEMBERS ====================
      case 'aidoo_list_members': {
        const { limit, offset, extensions, ...filter } = args as Record<string, unknown>;
        result = await aidooClient.getMembers(
          filter as Record<string, string>,
          { limit: limit as number, offset: offset as number },
          extensions as string[]
        );
        break;
      }
      case 'aidoo_get_member': {
        const { member_id, extensions } = args as { member_id: string; extensions?: string[] };
        result = await aidooClient.getMember(member_id, extensions);
        break;
      }
      case 'aidoo_create_member': {
        result = await aidooClient.createMember(args as Record<string, unknown>);
        break;
      }
      case 'aidoo_update_member': {
        const { member_id, ...data } = args as { member_id: string } & Record<string, unknown>;
        result = await aidooClient.updateMember(member_id, data);
        break;
      }

      // ==================== CONTRACTS ====================
      case 'aidoo_list_contracts': {
        const { limit, offset, extensions, ...filter } = args as Record<string, unknown>;
        result = await aidooClient.getContracts(
          filter as Record<string, string>,
          { limit: limit as number, offset: offset as number },
          extensions as string[]
        );
        break;
      }
      case 'aidoo_get_contract': {
        const { contract_id, extensions } = args as { contract_id: string; extensions?: string[] };
        result = await aidooClient.getContract(contract_id, extensions);
        break;
      }
      case 'aidoo_get_expiring_contracts': {
        const { min_end_date, max_end_date, limit, offset } = args as {
          min_end_date: string;
          max_end_date: string;
          limit?: number;
          offset?: number;
        };
        result = await aidooClient.getExpiringContracts(min_end_date, max_end_date, { limit, offset });
        break;
      }

      // ==================== CLASSES ====================
      case 'aidoo_list_classes': {
        const { limit, offset, extensions, ...filter } = args as Record<string, unknown>;
        result = await aidooClient.getClasses(
          filter as Record<string, string>,
          { limit: limit as number, offset: offset as number },
          extensions as string[]
        );
        break;
      }
      case 'aidoo_get_class': {
        const { class_id, extensions } = args as { class_id: string; extensions?: string[] };
        result = await aidooClient.getClass(class_id, extensions);
        break;
      }
      case 'aidoo_get_schedule': {
        const { start_date, end_date, limit, offset } = args as {
          start_date: string;
          end_date: string;
          limit?: number;
          offset?: number;
        };
        result = await aidooClient.getClassesByDateRange(start_date, end_date, { limit, offset });
        break;
      }

      // ==================== BOOKINGS ====================
      case 'aidoo_list_bookings': {
        const { limit, offset, extensions, ...filter } = args as Record<string, unknown>;
        result = await aidooClient.getBookings(
          filter as Record<string, string>,
          { limit: limit as number, offset: offset as number },
          extensions as string[]
        );
        break;
      }
      case 'aidoo_get_member_bookings': {
        const { member_id, limit, offset } = args as {
          member_id: string;
          limit?: number;
          offset?: number;
        };
        result = await aidooClient.getMemberBookings(member_id, { limit, offset });
        break;
      }
      case 'aidoo_create_booking': {
        const { member_id, class_id } = args as { member_id: string; class_id: string };
        result = await aidooClient.createBooking({ member_id, class_id });
        break;
      }
      case 'aidoo_cancel_booking': {
        const { booking_id } = args as { booking_id: string };
        result = await aidooClient.deleteBooking(booking_id);
        break;
      }

      // ==================== GYMS ====================
      case 'aidoo_list_gyms': {
        const { limit, offset } = args as { limit?: number; offset?: number };
        result = await aidooClient.getGyms({ limit, offset });
        break;
      }
      case 'aidoo_get_gym': {
        const { gym_id } = args as { gym_id: string };
        result = await aidooClient.getGym(gym_id);
        break;
      }

      // ==================== TRAINERS ====================
      case 'aidoo_list_trainers': {
        const { class_attendee_id, limit, offset } = args as {
          class_attendee_id?: string;
          limit?: number;
          offset?: number;
        };
        result = await aidooClient.getTrainers(
          class_attendee_id ? { class_attendee_id } : undefined,
          { limit, offset }
        );
        break;
      }
      case 'aidoo_get_trainer': {
        const { trainer_id } = args as { trainer_id: string };
        result = await aidooClient.getTrainer(trainer_id);
        break;
      }

      // ==================== CHECK-INS ====================
      case 'aidoo_list_checkins': {
        const { member_id, min_date, max_date, limit, offset } = args as {
          member_id?: string;
          min_date?: string;
          max_date?: string;
          limit?: number;
          offset?: number;
        };
        result = await aidooClient.getCheckIns({ member_id, min_date, max_date }, { limit, offset });
        break;
      }
      case 'aidoo_create_checkin': {
        const { member_id } = args as { member_id: string };
        result = await aidooClient.createCheckIn(member_id);
        break;
      }

      // ==================== WEBHOOKS ====================
      case 'aidoo_list_webhooks': {
        result = await aidooClient.getWebhooks();
        break;
      }
      case 'aidoo_create_webhook': {
        const {
          entity_name,
          observer_name,
          webhook_url,
          webhook_api_key,
          interval_seconds,
          extensions,
        } = args as {
          entity_name: string;
          observer_name: string;
          webhook_url: string;
          webhook_api_key?: string;
          interval_seconds?: number;
          extensions?: string[];
        };
        result = await aidooClient.createWebhook({
          entity_name,
          observer_name,
          api_url: webhook_url,
          api_key: webhook_api_key,
          interval_seconds,
          extensions,
        });
        break;
      }
      case 'aidoo_delete_webhook': {
        const { webhook_id } = args as { webhook_id: string };
        result = await aidooClient.deleteWebhook(webhook_id);
        break;
      }

      // ==================== STATISTICS ====================
      case 'aidoo_get_member_statistics': {
        const { member_id } = args as { member_id: string };
        result = await aidooClient.getMemberStatistics(member_id);
        break;
      }
      case 'aidoo_get_gym_statistics': {
        const { gym_id } = args as { gym_id?: string };
        result = await aidooClient.getGymStatistics(gym_id);
        break;
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${errorMessage}`,
        },
      ],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Aidoo MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
