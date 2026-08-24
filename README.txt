BLOQUEIO DE ABAS / TAB AUTO LOCK v1.3.1
==========================================

IDIOMA AUTOMÁTICO
-----------------
A extensão agora usa o idioma do navegador como padrão:

- Navegador em Português (Brasil / pt-BR):
  Nome: "Bloqueio de Abas"
  Interface: Português (Brasil)

- Qualquer outro idioma:
  Nome: "Tab Auto Lock"
  Interface: English

Isso inclui Português de Portugal (pt-PT), que seguirá a regra definida
para o projeto e usará inglês.

IMPORTANTE SOBRE O NOME DA EXTENSÃO
-----------------------------------
O nome exibido pelo Chrome/Opera é traduzido através do sistema oficial
de internacionalização do Manifest V3 (_locales + __MSG_extName__).

O default_locale agora é "en". Isso garante que navegadores que não sejam
pt-BR recebam o nome em inglês.

PRIMEIRO ACESSO
---------------
No primeiro acesso:
1. A extensão detecta automaticamente o idioma da interface do navegador.
2. A tela já abre nesse idioma.
3. O usuário cria a senha principal.
4. O seletor de idioma continua disponível para alteração manual.

BLOQUEIO DE TODAS AS ABAS
-------------------------
- "Bloquear todas as abas" continua iniciando como NÃO.
- Quando ativado, a escolha individual de aba fica desabilitada.
- Todas as abas HTTP/HTTPS abertas são protegidas.
- Novas abas HTTP/HTTPS abertas depois também são protegidas.

INSTALAÇÃO NO OPERA GX
----------------------
1. Extraia o ZIP.
2. Abra opera://extensions
3. Ative "Modo do desenvolvedor".
4. Remova/desative a versão anterior durante o teste.
5. Clique em "Carregar sem compactação".
6. Selecione a pasta tab-auto-lock-v1.3.1.

OBSERVAÇÃO
----------
Uma extensão não pode impedir que alguém com acesso administrativo ao
navegador a desative ou remova. O bloqueio do Windows continua sendo a
proteção principal do computador.


CORREÇÃO v1.3.1
---------------
Corrigido o desligamento do modo "Bloquear todas as abas".

Antes:
- Desmarcar o modo global apenas alterava o botão para "Não".
- As abas adicionadas pelo modo global permaneciam registradas como protegidas.
- Por isso continuavam bloqueando depois do tempo configurado.

Agora:
- Ao mudar "Bloquear todas as abas" para "Não", todas as proteções criadas
  automaticamente pelo modo global são removidas imediatamente.
- Novas abas deixam de receber proteção automática.
- Abas que já eram protegidas manualmente antes do modo global continuam
  protegidas e voltam ao seu tempo individual original.
