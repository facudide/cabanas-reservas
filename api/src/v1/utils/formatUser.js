// Un usuario siempre sale por acá: nunca el documento entero
const formatUser = (user) => ({
  id: user._id.toString(),
  nombre: user.nombre,
  email: user.email,
  role: user.role,
});

module.exports = { formatUser };
