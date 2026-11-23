import {
  Building2, ShoppingCart, MonitorCog, ShieldCheck, Wrench, BadgeCheck, Users, TrendingUp,
  LayoutDashboard, LifeBuoy, Code2, PackagePlus, Laptop, ClipboardList, AlertTriangle,
  HardDrive, Boxes, CalendarClock, BarChart3, Timer, Archive,
} from 'lucide-react';

/**
 * Registro de módulos (departamentos) del SAT.
 * `enabled: false` = aún no migrado; aparece en el inicio como "Próximamente".
 * `nav` = menú lateral del módulo, agrupado por secciones.
 */
export const MODULES = [
  {
    key: 'sistemas',
    name: 'Sistemas',
    description: 'Soportes, desarrollos, insumos e inventario de equipos',
    icon: MonitorCog,
    enabled: true,
    nav: [
      {
        section: 'General',
        items: [{ to: '', label: 'Dashboard', icon: LayoutDashboard, end: true }],
      },
      {
        section: 'Solicitudes',
        items: [
          { to: 'soportes', label: 'Soporte a usuarios', icon: LifeBuoy },
          { to: 'desarrollos', label: 'Desarrollo de aplicaciones', icon: Code2 },
          { to: 'insumos/solicitudes', label: 'Solicitud de insumos', icon: PackagePlus },
        ],
      },
      {
        section: 'Inventario',
        items: [
          { to: 'equipos', label: 'Equipos', icon: Laptop },
          { to: 'insumos', label: 'Insumos / consumibles', icon: Boxes, end: true },
        ],
      },
      {
        section: 'Procesos',
        items: [
          { to: 'mantenimientos', label: 'Mantenimientos', icon: Wrench },
          { to: 'planificacion', label: 'Planificación', icon: CalendarClock },
          { to: 'incidencias', label: 'Incidencias', icon: AlertTriangle },
          { to: 'cintas', label: 'Control de cintas backup', icon: HardDrive },
        ],
      },
      {
        section: 'Reportes',
        items: [
          { to: 'reportes/indicadores', label: 'Índices de calidad', icon: BarChart3 },
          { to: 'reportes/tiempos', label: 'Tiempos de atención', icon: Timer },
          { to: 'reportes/inventario', label: 'Inventario de equipos', icon: Archive },
          { to: 'reportes/general', label: 'Reportes generales', icon: ClipboardList },
        ],
      },
    ],
  },
  { key: 'administracion', name: 'Administración', description: 'Gestión administrativa', icon: Building2, enabled: false },
  { key: 'compras', name: 'Compras', description: 'Requisiciones y órdenes', icon: ShoppingCart, enabled: false },
  { key: 'seguridad', name: 'Seguridad', description: 'Seguridad industrial y control de acceso', icon: ShieldCheck, enabled: false },
  { key: 'mantenimiento', name: 'Mantenimiento', description: 'Órdenes de trabajo de planta', icon: Wrench, enabled: false },
  { key: 'calidad', name: 'Calidad', description: 'Gestión de la calidad', icon: BadgeCheck, enabled: false },
  { key: 'rrhh', name: 'RRHH', description: 'Talento humano', icon: Users, enabled: false },
  { key: 'variaciones', name: 'Variaciones', description: 'Variaciones de nómina', icon: TrendingUp, enabled: false },
];

export const getModule = (key) => MODULES.find((m) => m.key === key);
