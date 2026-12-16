# Cabañas Reservas

Web de reservas para cabañas de alquiler: los clientes ven las cabañas y su disponibilidad y mandan
una solicitud de reserva; los dueños confirman, cargan las reservas que les llegan por WhatsApp y
bloquean fechas desde un panel pensado para el celular.

- `api/`: Node, Express, MongoDB (Mongoose), Joi
- `web/`: React, Vite, Redux Toolkit
- `docs/`: [contrato de la API](docs/api-contract.md) · [roadmap](docs/roadmap.md)

El proyecto se desarrolla con dos agentes de IA en paralelo (Claude y Codex). Las reglas para ambos
están en [AGENTS.md](AGENTS.md).

## Correr en local

Los pasos se completan cuando estén los esqueletos (tareas 1.1 y 1.2 del roadmap).

```bash
cp api/.env.example api/.env   # y completar
cp web/.env.example web/.env
```
