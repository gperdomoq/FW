// Mocks compartidos de next/navigation. jest.setup.ts los registra una sola
// vez para toda la suite; cada archivo de prueba los importa para poder
// verificar (o resetear) las llamadas a push/replace.
export const mockPush = jest.fn();
export const mockReplace = jest.fn();
export const mockBack = jest.fn();
