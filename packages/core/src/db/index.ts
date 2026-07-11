import type { Cliente } from '../domain/cliente.js';
import type { MappingTemplate } from '../mapping/template.js';

/**
 * Acceso a datos locales (SQLite / better-sqlite3): catálogo de clientes,
 * plantillas de mapeo e histórico de legalizaciones.
 * Se implementa igual para web (VPS) y escritorio (Electron).
 * TODO (Etapa persistencia).
 */
export interface Repositorio {
  listarClientes(): Promise<Cliente[]>;
  guardarCliente(cliente: Cliente): Promise<void>;
  listarPlantillas(clienteId: string): Promise<MappingTemplate[]>;
  guardarPlantilla(plantilla: MappingTemplate): Promise<void>;
}
