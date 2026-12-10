export type Recovery = 'permission' | 'app-settings' | 'location-settings' | 'retry';
export interface LocationIssue { title: string; message: string; recovery: Recovery }

export const permissionIssue = (blocked: boolean): LocationIssue => ({
  title: 'Permiso de ubicación denegado',
  message: blocked
    ? 'Puedes permitir el acceso desde los ajustes de GarageTitan.'
    : 'Permite el acceso para obtener la ubicación de este dispositivo.',
  recovery: blocked ? 'app-settings' : 'permission',
});

export function locationIssue(error: unknown): LocationIssue {
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
  switch (code) {
    case 'OS-PLUG-GLOC-0003':
    case 1:
      return permissionIssue(false);
    case 'OS-PLUG-GLOC-0007':
    case 'OS-PLUG-GLOC-0009':
    case 'OS-PLUG-GLOC-0017':
      return { title: 'Servicios de ubicación desactivados', message: 'Activa la ubicación en Android y vuelve a solicitar una lectura.', recovery: 'location-settings' };
    case 'OS-PLUG-GLOC-0010':
    case 3:
      return { title: 'Tiempo de espera agotado', message: 'Android no entregó una lectura a tiempo. Busca un lugar con mejor señal y vuelve a intentar.', recovery: 'retry' };
    case 'OS-PLUG-GLOC-0014':
    case 'OS-PLUG-GLOC-0015':
    case 'OS-PLUG-GLOC-0016':
      return { title: 'Proveedor de ubicación no disponible', message: 'Android informó un problema con el proveedor de ubicación. Revisa sus ajustes y vuelve a intentar.', recovery: 'location-settings' };
    default:
      return { title: 'Ubicación temporalmente no disponible', message: 'El dispositivo no pudo obtener una posición válida. Vuelve a intentarlo.', recovery: 'retry' };
  }
}
