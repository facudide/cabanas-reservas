# Pedacito de Pueblo

Web de disponibilidad de las cabañas de *Pedacito de Pueblo*, que tiene dos lugares: el Rancho del río y la
Chacra. Los clientes ven las cabañas y qué días están libres u ocupados, y para reservar escriben por
WhatsApp. Los dueños marcan las reservas y bloquean fechas desde un panel pensado para el celular.

- `api/`: Node, Express, MongoDB (Mongoose), Joi
- `web/`: React, Vite, Redux Toolkit
- `docs/`: [contrato de la API](docs/api-contract.md) · [roadmap](docs/roadmap.md)

El proyecto se desarrolla con dos agentes de IA en paralelo (Claude y Codex). Las reglas para ambos
están en [AGENTS.md](AGENTS.md).

## Correr en local

```bash
cp api/.env.example api/.env   # y completar
cp web/.env.example web/.env
```

Los pasos completos se terminan de escribir cuando esté la conexión real entre el front y la API (tarea 4.1).
