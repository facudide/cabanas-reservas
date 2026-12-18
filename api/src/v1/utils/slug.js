// "Cabaña del Sauce" -> "cabana-del-sauce": sin tildes, en minúsculas y con guiones
const generarSlug = (texto) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// Si el slug ya existe agrega -2, -3... El slug no se cambia después: Google ya indexó esa URL
const slugUnico = async (Modelo, nombre) => {
  const base = generarSlug(nombre);

  if (!base) {
    const error = new Error("El nombre tiene que tener letras o números");
    error.status = 400;
    throw error;
  }

  let slug = base;
  let numero = 2;
  while (await Modelo.exists({ slug })) {
    slug = `${base}-${numero}`;
    numero += 1;
  }
  return slug;
};

module.exports = { generarSlug, slugUnico };
