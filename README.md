# projet-fin-annee

Après un changement de dépendances, relancer avec `docker compose up --build --renew-anon-volumes`, sinon les anciens node_modules restent dans les volumes.

Pour lancer les tests dans le conteneur : `docker compose run --rm frontend npm run test:frontend`
