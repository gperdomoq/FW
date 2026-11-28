import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@/test-utils/render";
import { mockPush } from "@/test-utils/navigation";
import PerfilForm from "../PerfilForm";
import * as store from "@/lib/storage";


// la API falsa (/users/me) la reconoce igual que el back reconoce el token.
function seedUsuarioLogueado(overrides: Partial<store.User> = {}) {
  const user = store.createUser({
    name: "Ana Torres",
    email: "ana@example.com",
    password: "claveSegura123",
    ...overrides,
  });
  store.setSessionUserId(user.id);
  return user;
}

async function esperarFormListo(nombreEsperado: string) {
  await waitFor(() =>
    expect(screen.getByLabelText("Nombre completo")).toHaveValue(nombreEsperado),
  );
}

describe("HU03 — Editar perfil", () => {
  it("caso exitoso: edita el nombre y muestra confirmación", async () => {
    seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<PerfilForm />);
    await esperarFormListo("Ana Torres");

    const nombre = await screen.findByLabelText("Nombre completo");
    await user.clear(nombre);
    await user.type(nombre, "Ana Torres Ramírez");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("Tus datos fueron actualizados")).toBeInTheDocument();
    expect(store.findUserByEmail("ana@example.com")?.name).toBe("Ana Torres Ramírez");
  });

  it("caso que falla: no permite cambiar a un correo ya usado por otra cuenta", async () => {
    seedUsuarioLogueado();
    store.createUser({ name: "Otro", email: "ocupado@example.com", password: "otraClave123" });

    const user = userEvent.setup();
    render(<PerfilForm />);
    await esperarFormListo("Ana Torres");

    const email = await screen.findByLabelText("Correo electrónico");
    await user.clear(email);
    await user.type(email, "ocupado@example.com");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("Ya existe una cuenta con este correo")).toBeInTheDocument();
  });

  it("caso que falla: una nueva contraseña muy corta muestra error y no se guarda", async () => {
    seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<PerfilForm />);
    await esperarFormListo("Ana Torres");

    const nuevaPassword = await screen.findByLabelText("Nueva contraseña (opcional)");
    await user.type(nuevaPassword, "123");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(
      await screen.findByText("La contraseña debe tener al menos 8 caracteres"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Tus datos fueron actualizados")).not.toBeInTheDocument();
  });

  it("caso que falla: cambiar la contraseña sin escribir la actual muestra error", async () => {
    seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<PerfilForm />);
    await esperarFormListo("Ana Torres");

    await user.type(await screen.findByLabelText("Nueva contraseña (opcional)"), "nuevaClave123");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(
      await screen.findByText("Escribe tu contraseña actual para cambiarla"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Tus datos fueron actualizados")).not.toBeInTheDocument();
  });

  it("caso que falla: con la contraseña actual incorrecta (403) no cambia la clave", async () => {
    seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<PerfilForm />);
    await esperarFormListo("Ana Torres");

    await user.type(await screen.findByLabelText("Nueva contraseña (opcional)"), "nuevaClave123");
    await user.type(screen.getByLabelText("Contraseña actual"), "claveIncorrecta");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("La contraseña no es correcta")).toBeInTheDocument();
    expect(screen.queryByText("Tus datos fueron actualizados")).not.toBeInTheDocument();
    expect(store.findUserByEmail("ana@example.com")?.password).toBe("claveSegura123");
  });

  it("caso exitoso: cambia la contraseña cuando la actual es correcta", async () => {
    seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<PerfilForm />);
    await esperarFormListo("Ana Torres");

    await user.type(await screen.findByLabelText("Nueva contraseña (opcional)"), "nuevaClave123");
    await user.type(screen.getByLabelText("Contraseña actual"), "claveSegura123");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("Tus datos fueron actualizados")).toBeInTheDocument();
    expect(store.findUserByEmail("ana@example.com")?.password).toBe("nuevaClave123");
  });
});

describe("HU04 — Eliminar cuenta", () => {
  it("caso exitoso: elimina la cuenta con la contraseña correcta y redirige al inicio", async () => {
    const usuario = seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<PerfilForm />);

    await user.click(await screen.findByTestId("btn-abrir-eliminar-cuenta"));
    await user.type(screen.getByLabelText("Contraseña actual"), "claveSegura123");
    await user.click(screen.getByTestId("btn-confirmar"));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/es"));
    expect(store.getUsers().find((u) => u.id === usuario.id)).toBeUndefined();
  });

  it("caso que falla: no elimina la cuenta si la contraseña actual es incorrecta", async () => {
    const usuario = seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<PerfilForm />);

    await user.click(await screen.findByTestId("btn-abrir-eliminar-cuenta"));
    await user.type(screen.getByLabelText("Contraseña actual"), "claveIncorrecta");
    await user.click(screen.getByTestId("btn-confirmar"));

    expect(await screen.findByText("La contraseña no es correcta")).toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
    expect(store.getUsers().find((u) => u.id === usuario.id)).toBeTruthy();
  });

  it("caso que falla: cancelar el diálogo conserva la cuenta", async () => {
    const usuario = seedUsuarioLogueado();
    const user = userEvent.setup();
    render(<PerfilForm />);

    await user.click(await screen.findByTestId("btn-abrir-eliminar-cuenta"));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(store.getUsers().find((u) => u.id === usuario.id)).toBeTruthy();
    expect(mockPush).not.toHaveBeenCalled();
  });
});