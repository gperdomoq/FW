import { sembrarUsuarioFalso } from "./auth-stub";
// Test account only; production components obtain the session through useAuth.
export const usuarioVivienda = {id:"martin-e2e",name:"Martín",email:"martin-e2e@example.com",password:"claveSegura123"};
export const apartamentoPrueba = {id:"galerias-e2e",ownerId:usuarioVivienda.id,zonaId:"3",nombre:"Apartamento Galerías de prueba",localidad:"Teusaquillo",direccion:"Calle 53 #24-10, Bogotá",precio:1450000,habitaciones:2,area:52,descripcion:"Cerca del parque de Galerías",lat:4.641,lng:-74.077};
export function iniciarVivienda() {
  cy.intercept("GET","https://*.tile.openstreetmap.org/**",{statusCode:204});
  cy.intercept("GET","https://example.com/galerias.jpg",{headers:{"content-type":"image/svg+xml"},body:'<svg xmlns="http://www.w3.org/2000/svg" width="80" height="60"><rect width="80" height="60" fill="green"/></svg>'});

  const token = sembrarUsuarioFalso(usuarioVivienda);
  cy.visitar("/es/apartamentos",{onBeforeLoad(win){
    win.localStorage.clear();
    win.localStorage.setItem("convive:users",JSON.stringify([usuarioVivienda]));
    win.localStorage.setItem("convive_token",token);
  }});
  cy.contains("a", "Publicar apartamento").should("be.visible");
  cy.get("[data-cy=apartment-card]").should("have.length",20);
}
export function publicarVivienda() {
  cy.get("[data-cy=input-nombre]").type(apartamentoPrueba.nombre);
  cy.get("[data-cy=input-zonaId]").select("3");
  cy.get("[data-cy=input-direccion]").type(apartamentoPrueba.direccion);
  cy.get("[data-cy=input-precio]").type(String(apartamentoPrueba.precio));
  cy.get("[data-cy=input-area]").type(String(apartamentoPrueba.area));
  cy.get("[data-cy=input-descripcion]").type(apartamentoPrueba.descripcion);
  cy.get("[data-cy=input-imagen]").type("https://example.com/galerias.jpg");
  cy.get("[data-cy=submit-apartment]").click();
  return tarjetaPropia().should("be.visible");
}
export function tarjetaPropia(){return cy.contains("[data-cy=apartment-card]",apartamentoPrueba.nombre);}
export function sembrarPropio(){
  // Publish through the UI so the existing demo dataset is preserved.
  return publicarVivienda();
}
export function visitarSinSesion(url:string){cy.visitar(url,{onBeforeLoad(win){win.localStorage.removeItem("convive_token");}});}
export function recargarVivienda(){cy.reload();cy.get('html[data-hidratado="true"]',{timeout:15000}).should("exist");}