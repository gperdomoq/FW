import "@testing-library/jest-dom";
import { configure } from "@testing-library/react";
import { mockPush, mockReplace, mockBack } from "./src/test-utils/navigation";
import * as mockNextIntl from "./src/test-utils/next-intl-mock";
import mockLucideReactIcons from "./src/test-utils/lucide-react-mock";
import { reiniciarApiMock, responderComoElBack } from "./src/test-utils/api-mock";
// algunos tests llenan formularios largos
jest.setTimeout(20000);
configure({ testIdAttribute: "data-cy" });

// Las pruebas no salen a la red: una API falsa responde como el back
global.fetch = jest.fn(async (entrada: RequestInfo | URL, init?: RequestInit) =>
  responderComoElBack(entrada, init),
) as unknown as typeof fetch;

jest.mock("next-intl", () => mockNextIntl);
jest.mock("lucide-react", () => mockLucideReactIcons);

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: mockBack }),
  usePathname: () => "/es/preferencias",
  useParams: () => ({ locale: "es" }),
  useSearchParams: () => new URLSearchParams(),
}));

// El AuthProvider solo pregunta quién es (GET /users/me) si hay token guardado.

beforeEach(() => {
  window.localStorage.setItem("convive_token", "token-de-prueba");
});

afterEach(() => {
  reiniciarApiMock();
  mockPush.mockClear();
  mockReplace.mockClear();
  mockBack.mockClear();
  window.localStorage.clear();
});