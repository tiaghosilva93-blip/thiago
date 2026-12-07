# Como ligar a página à planilha e ao Google Agenda (≈10 minutos)

O script roda na **sua** conta do Google. Ele:
- salva cada lead numa planilha, com uma linha por pessoa e o status atualizado;
- mostra na página só os horários em que sua agenda está livre;
- cria o evento na sua agenda com **Google Meet** e envia o convite para o e-mail do cliente.

## Passo a passo

1. **Abra a planilha que já criei no seu Google Drive:**
   <https://docs.google.com/spreadsheets/d/1ZDpi-R7i7V5HU-O9C5qNvJ9pyD0wW_XXkKkT8sjWmGE/edit>
2. No menu da planilha, clique em **Extensões → Apps Script**.
3. Apague o código que aparece e cole todo o conteúdo do arquivo `Code.gs`.
4. Clique na engrenagem **Configurações do projeto** e marque
   **"Mostrar arquivo de manifesto appsscript.json no editor"**.
   Volte ao **Editor**, abra o arquivo `appsscript.json`, apague o conteúdo e cole o do arquivo `appsscript.json`.
   Isso ativa o Google Agenda/Meet e o fuso de São Paulo.
5. Salve (ícone de disquete). No topo, escolha a função **`setup`** e clique em **Executar**.
   - O Google vai pedir autorização. Clique em **Revisar permissões**, escolha sua conta e depois
     **Avançado → Acessar (não seguro)**. É seguro: o aviso aparece porque o script é seu, não de uma empresa verificada. Por fim, clique em **Permitir**.
   - Depois disso, a aba passa a se chamar **Leads** e o cabeçalho fica vermelho.
6. Clique em **Implantar → Nova implantação**. Na engrenagem, escolha **App da Web** e configure:
   - **Executar como:** Eu
   - **Quem pode acessar:** Qualquer pessoa
   - Clique em **Implantar** e copie a **URL do app da Web**, que termina em `/exec`.
7. **Me envie essa URL e o seu número de WhatsApp com DDD.** Eu coloco na página e publico.

## Colunas da planilha

ID · Data/Hora · Nome · WhatsApp · E-mail · Cidade · Objetivo · Valor do bem · Parcela ·
Quando usar · Lance · **Status** · Call agendada · Link do Meet · Origem (UTM) · Página

**Status** pode ser:
- `Novo lead`: preencheu o formulário.
- `Chamou no WhatsApp`: clicou no botão do WhatsApp.
- `Call agendada`: o evento com Meet foi criado.
- `Pediu call (confirmar manualmente)`: a agenda não respondeu na hora. Você confirma com o cliente.

A coluna **Origem (UTM)** mostra de qual anúncio o lead veio, desde que os links dos anúncios tenham
`?utm_source=meta&utm_campaign=nome-da-campanha`.

## Ajustes (no topo do `Code.gs`)

- `HORARIOS`: horários oferecidos (padrão: 9h, 10h, 11h, 14h, 16h e 18h).
- `DURACAO_MIN`: duração da call (padrão: 30 minutos).
- `DIAS`: quantos dias úteis à frente aparecem (padrão: 5).
- `TITULO`: título do evento na agenda.

> Sempre que alterar o código, vá em **Implantar → Gerenciar implantações → ✏️ → Versão: Nova versão → Implantar**.
> Assim a URL continua a mesma.
