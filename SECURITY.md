# Politique de sécurité

## Signaler une vulnérabilité

Merci de **ne pas** signaler de problème de sécurité dans des issues, des pull requests ou des discussions publiques.

Signale-le en privé via GitHub : **[Signaler une vulnérabilité](https://github.com/ElioTourvieille/origin-hq/security/advisories/new)** (onglet **Security** du dépôt). Seuls les mainteneurs voient ton signalement.

Indique ce que tu as trouvé, les étapes pour le reproduire, ainsi que les versions de HQ, de Docker Sandboxes (`sbx version`) et de ton système d'exploitation.

Nous confirmons la réception de ton signalement sous 2 jours ouvrés, te tenons informé pendant la correction et te citons dans l'avis si tu le souhaites.

## Ce qui compte

Origin HQ fait tourner des agents IA sur ta machine, donc nous voulons tout particulièrement entendre parler de :

- un agent qui sort de sa Docker Sandbox, ou accède à des fichiers, des clés ou des programmes de ta machine auxquels il ne devrait pas accéder ;
- un agent qui atteint des sites web non autorisés pour sa sandbox ;
- tout ce qui permet à une page web, à un autre utilisateur de la machine ou à un agent de piloter HQ (son serveur local, son WebSocket ou son MCP d'équipe) sans son token ;
- des secrets (clés d'API, clés de service, variables d'app) qui fuient dans une sandbox, des logs, le navigateur ou git.

Les bugs de Docker Sandboxes lui-même doivent aussi être signalés à Docker. Nous t'aidons volontiers à les transmettre.

## Versions prises en charge

Seule la dernière version publiée sur GitHub Packages reçoit les correctifs de sécurité. Mets à jour avec `npx @eliotourvieille/origin-hq@latest`.
