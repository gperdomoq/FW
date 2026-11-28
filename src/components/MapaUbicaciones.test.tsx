import { act, render, waitFor } from "@testing-library/react";
import MapaUbicaciones, { type PuntoMapa } from "@/components/MapaUbicaciones";
import * as L from "leaflet";

const mockMap = { setView: jest.fn().mockReturnThis(), on: jest.fn().mockReturnThis(), fitBounds: jest.fn(), stop: jest.fn(), remove: jest.fn() };
const mockLayers = { addTo: jest.fn().mockReturnThis(), clearLayers: jest.fn() };
const mockMarker = { addTo: jest.fn().mockReturnThis(), bindPopup: jest.fn(), on: jest.fn(), setRadius: jest.fn(), setStyle: jest.fn() };
jest.mock("leaflet", () => ({ map: jest.fn(() => mockMap), tileLayer: jest.fn(() => ({ addTo: jest.fn() })), layerGroup: jest.fn(() => mockLayers), circleMarker: jest.fn(() => mockMarker) }));
jest.mock("next-intl", () => {
  const t = (key: string) => key;
  return { useTranslations: () => t };
});
const point: PuntoMapa = { id: "apt", nombre: "Galerías", tipo: "apartamento", lat: 4.64, lng: -74.07, href: "/es/apartamentos/apt" };
beforeEach(() => { jest.clearAllMocks(); });

describe("mapa — regresión de ciclo de vida y compatibilidad", () => {
  it("actualiza puntos y selección sin recrear la instancia", async () => {
    const { rerender } = render(<MapaUbicaciones puntos={[point]} />);
    await waitFor(() => expect(L.circleMarker).toHaveBeenCalled());
    rerender(<MapaUbicaciones puntos={[{ ...point, lat: 4.65 }]} seleccionado="apt" />);
    await waitFor(() => expect(L.circleMarker).toHaveBeenLastCalledWith([4.65, -74.07], expect.objectContaining({ radius: 10, weight: 2 })));
    expect(mockMarker.setRadius).toHaveBeenLastCalledWith(14);
    expect(mockMarker.setStyle).toHaveBeenLastCalledWith({ color: "#3a2e2a", weight: 4 });
    expect(L.map).toHaveBeenCalledTimes(1);
    expect(mockMap.remove).not.toHaveBeenCalled();
  });
  it("seleccionar mantiene los marcadores existentes y la vista", async () => {
    const puntos = [point];
    const { rerender } = render(<MapaUbicaciones puntos={puntos} />);
    await waitFor(() => expect(L.circleMarker).toHaveBeenCalled());
    const clears = mockLayers.clearLayers.mock.calls.length;
    const fits = mockMap.fitBounds.mock.calls.length;
    rerender(<MapaUbicaciones puntos={puntos} seleccionado="apt" />);
    expect(mockMarker.setRadius).toHaveBeenLastCalledWith(14);
    expect(mockLayers.clearLayers).toHaveBeenCalledTimes(clears);
    expect(mockMap.fitBounds).toHaveBeenCalledTimes(fits);
    expect(L.circleMarker).toHaveBeenCalledTimes(1);
  });
  it("detiene animaciones y elimina el mapa al salir", async () => {
    const { unmount } = render(<MapaUbicaciones puntos={[point]} />);
    await waitFor(() => expect(L.circleMarker).toHaveBeenCalled());
    expect(L.map).toHaveBeenCalledWith(expect.any(HTMLElement), expect.objectContaining({ zoomAnimation: false, inertia: false }));
    unmount();
    expect(mockMap.stop).toHaveBeenCalled();
    expect(mockMap.remove).toHaveBeenCalledTimes(1);
  });
  it("no crea un mapa si se desmonta antes de cargar Leaflet", async () => {
    const { unmount } = render(<MapaUbicaciones puntos={[point]} />);
    unmount();
    await act(async () => { await Promise.resolve(); });
    expect(L.map).not.toHaveBeenCalled();
  });
  it("conserva selección, pin, lugares de referencia y aislamiento de capas", async () => {
    const select = jest.fn(); const pick = jest.fn();
    const { container } = render(<MapaUbicaciones puntos={[{ ...point, tipo: "lugar" }]} onSelect={select} onPick={pick} />);
    await waitFor(() => expect(L.circleMarker).toHaveBeenCalled());
    expect(L.circleMarker).toHaveBeenCalledWith([point.lat, point.lng], expect.objectContaining({ fillColor: "#c9b89d" }));
    const selectHandler = mockMarker.on.mock.calls.find(([event]) => event === "click")![1];
    const pickHandler = mockMap.on.mock.calls.find(([event]) => event === "click")![1];
    selectHandler(); pickHandler({ latlng: { lat: 4.65, lng: -74.08 } });
    expect(select).toHaveBeenCalledWith("apt");
    expect(pick).toHaveBeenCalledWith(4.65, -74.08);
    expect(container.firstChild).toHaveClass("isolate");
  });
});
