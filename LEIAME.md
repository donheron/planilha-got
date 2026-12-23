# GOT · Cidade Alta RP

Site estático para o GitHub Pages. Não precisa de Node.js.

## Publicar
1. Crie um repositório no GitHub (ex.: `got`).
2. **Add file → Upload files** e envie todos os arquivos desta pasta, na raiz do repositório.
3. Se você já tinha membros cadastrados, envie o seu `data.json` antigo no lugar do que veio aqui.
4. **Nunca envie `users.json`** (era do servidor antigo).
5. **Settings → Pages → Deploy from a branch → main → / (root) → Save**.
6. Em um ou dois minutos o site abre em `https://SEU-USUARIO.github.io/got/`.

## Token para editar
1. https://github.com/settings/personal-access-tokens/new
2. *Repository access*: **Only select repositories** → o repositório do site.
3. *Permissions → Repository → Contents*: **Read and write**.
4. Gere, copie e cole em **Entrar** no site. Guarde como se fosse uma senha.

## Outros administradores
Adicione a pessoa em **Settings → Collaborators**. Se o repositório for de uma conta pessoal,
o token novo (fine-grained) dela não enxerga o repositório: ela precisa de um token *classic*
com o escopo `public_repo`, que dá acesso a todos os repositórios públicos dela.

## Bom saber
- Quem não entrou vê as alterações depois de 1 ou 2 minutos (tempo do Pages publicar).
- Em repositório público, o `data.json` e o histórico dele ficam visíveis para qualquer pessoa.
