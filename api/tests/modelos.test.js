// Sin mocks: usa los modelos de verdad (sin base) para ver cómo salen en el JSON
const Lugar = require("../src/v1/models/lugar.model");
const Cabana = require("../src/v1/models/cabana.model");

describe("lo que sale en el JSON", () => {
  it("las fotos nunca muestran el publicId de Cloudinary, en lugares ni cabañas", () => {
    const lugar = new Lugar({
      slug: "rancho-del-rio",
      nombre: "Rancho del río",
      fotos: [{ url: "https://res.cloudinary.com/demo/1.jpg", publicId: "secreto-1", alt: "El río", orden: 0 }],
    });
    const cabana = new Cabana({
      lugar: lugar._id,
      slug: "cabana-del-sauce",
      nombre: "Cabaña del Sauce",
      capacidad: 4,
      reservasVersion: 7,
      fotos: [{ url: "https://res.cloudinary.com/demo/2.jpg", publicId: "secreto-2" }],
    });

    const texto = JSON.stringify([lugar.toJSON(), cabana.toJSON()]);

    expect(texto).not.toContain("publicId");
    expect(texto).not.toContain("secreto");
    expect(texto).not.toContain("reservasVersion");
    expect(lugar.toJSON().fotos[0]).toMatchObject({ url: "https://res.cloudinary.com/demo/1.jpg", alt: "El río", orden: 0 });
    expect(lugar.toJSON().fotos[0].id).toBeDefined();
  });
});
