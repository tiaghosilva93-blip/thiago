/**
 * Thiago Silva · Consultor Ademicon
 * Recebe os leads da página thiago-consorcio.vercel.app, salva na planilha
 * e agenda a call no Google Agenda com Google Meet (convite enviado ao cliente).
 *
 * Como instalar: veja o arquivo COMO-CONFIGURAR.md.
 */

const CONFIG = {
  ABA: 'Leads',                       // nome da aba da planilha
  CALENDARIO: 'primary',              // 'primary' = sua agenda principal
  FUSO: 'America/Sao_Paulo',
  DURACAO_MIN: 30,                    // duração da call
  HORARIOS: ['09:00', '10:00', '11:00', '14:00', '16:00', '18:00'],
  DIAS: 5,                            // próximos dias úteis oferecidos
  TITULO: 'Consórcio Ademicon · Thiago Silva x {nome}'
};

const COLUNAS = ['ID', 'Data/Hora', 'Nome', 'WhatsApp', 'E-mail', 'Cidade', 'Objetivo',
  'Valor do bem', 'Parcela', 'Quando usar', 'Lance', 'Status', 'Call agendada',
  'Link do Meet', 'Origem (UTM)', 'Página'];

/* Rode esta função uma vez no editor para autorizar o acesso e criar o cabeçalho. */
function setup() {
  aba_();
  horariosLivres_();
  Logger.log('Tudo certo! Agora publique como App da Web.');
}

function doGet(e) {
  try {
    if (e && e.parameter && e.parameter.acao === 'horarios') {
      return json_({ ok: true, duracao: CONFIG.DURACAO_MIN, dias: horariosLivres_() });
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, erro: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.site) return json_({ ok: true });            // armadilha anti-robô
    if (!d.id || !d.nome) return json_({ ok: false, erro: 'Dados incompletos.' });
    if (d.evento === 'agendamento') return json_(agendar_(d));
    salvar_(d, {});
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, erro: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Planilha ---------- */

function aba_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(CONFIG.ABA);
  if (!sh) {                                           // usa a primeira aba e a renomeia
    sh = ss.getSheets()[0];
    sh.setName(CONFIG.ABA);
  }
  if (sh.getLastRow() === 0) sh.appendRow(COLUNAS);
  if (sh.getFrozenRows() !== 1) {                      // formata o cabeçalho uma vez
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, COLUNAS.length).setFontWeight('bold').setBackground('#ee3124').setFontColor('#ffffff');
    sh.getRange('D:D').setNumberFormat('@');           // WhatsApp como texto
  }
  return sh;
}

function salvar_(d, extra) {
  const sh = aba_();
  const n = sh.getLastRow() - 1;
  const ids = n > 0 ? sh.getRange(2, 1, n, 1).getValues().map(r => String(r[0])) : [];
  const idx = ids.indexOf(String(d.id));
  const status = { lead: 'Novo lead', whatsapp: 'Chamou no WhatsApp', agendamento: 'Call agendada', pedido_agendamento: 'Pediu call (confirmar manualmente)' }[d.evento] || d.evento;

  const linha = [d.id, new Date(), d.nome, d.whatsapp, d.email || '', d.cidade, d.objetivo, d.valor,
    d.parcela, d.prazo, d.lance, status, extra.quando || d.agendamento || '', extra.meet || '', d.utm || '', d.origem || ''];

  if (idx < 0) {
    sh.appendRow(linha);
    return;
  }
  const row = idx + 2;
  const atual = sh.getRange(row, 1, 1, COLUNAS.length).getValues()[0];
  linha[1] = atual[1];                                   // mantém data de criação
  [4, 12, 13].forEach(i => { if (!linha[i]) linha[i] = atual[i]; });
  if (atual[11] === 'Call agendada' && d.evento !== 'agendamento') linha[11] = atual[11];
  sh.getRange(row, 1, 1, COLUNAS.length).setValues([linha]);
}

/* ---------- Agenda ---------- */

function inicio_(dataISO, hora) {
  return Utilities.parseDate(dataISO + ' ' + hora, CONFIG.FUSO, 'yyyy-MM-dd HH:mm');
}

function ocupado_(ini, fim) {
  const res = Calendar.Freebusy.query({
    timeMin: ini.toISOString(),
    timeMax: fim.toISOString(),
    timeZone: CONFIG.FUSO,
    items: [{ id: CONFIG.CALENDARIO }]
  });
  const cal = res.calendars[CONFIG.CALENDARIO] || Object.values(res.calendars)[0] || { busy: [] };
  return (cal.busy || []).map(b => [new Date(b.start), new Date(b.end)]);
}

function livre_(ini, busy) {
  const fim = new Date(ini.getTime() + CONFIG.DURACAO_MIN * 60000);
  return ini > new Date() && !busy.some(([a, b]) => ini < b && fim > a);
}

function proximosDias_() {
  const dias = [];
  const d = new Date();
  while (dias.length < CONFIG.DIAS) {
    d.setDate(d.getDate() + 1);
    const semana = Number(Utilities.formatDate(d, CONFIG.FUSO, 'u'));   // 1=seg ... 7=dom
    if (semana <= 5) dias.push(Utilities.formatDate(d, CONFIG.FUSO, 'yyyy-MM-dd'));
  }
  return dias;
}

function horariosLivres_() {
  const dias = proximosDias_();
  const busy = ocupado_(inicio_(dias[0], '00:00'), inicio_(dias[dias.length - 1], '23:59'));
  return dias.map(dia => ({ data: dia, horarios: CONFIG.HORARIOS.filter(h => livre_(inicio_(dia, h), busy)) }));
}

function agendar_(d) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.data || '') || CONFIG.HORARIOS.indexOf(d.hora) < 0) {
    return { ok: false, erro: 'Horário inválido.' };
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email || '')) return { ok: false, erro: 'E-mail inválido.' };

  const ini = inicio_(d.data, d.hora);
  const fim = new Date(ini.getTime() + CONFIG.DURACAO_MIN * 60000);
  if (!livre_(ini, ocupado_(ini, fim))) return { ok: false, erro: 'ocupado' };

  const descricao = [
    'Call de consórcio agendada pelo site.',
    '',
    'Nome: ' + d.nome,
    'WhatsApp: ' + d.whatsapp,
    'Cidade: ' + d.cidade,
    'Objetivo: ' + d.objetivo,
    'Valor do bem: ' + d.valor,
    'Parcela ideal: ' + d.parcela,
    'Quando usar: ' + d.prazo,
    'Lance: ' + d.lance
  ].join('\n');

  const ev = Calendar.Events.insert({
    summary: CONFIG.TITULO.replace('{nome}', d.nome),
    description: descricao,
    start: { dateTime: ini.toISOString(), timeZone: CONFIG.FUSO },
    end: { dateTime: fim.toISOString(), timeZone: CONFIG.FUSO },
    attendees: [{ email: d.email, displayName: d.nome }],
    conferenceData: {
      createRequest: { requestId: Utilities.getUuid(), conferenceSolutionKey: { type: 'hangoutsMeet' } }
    },
    reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 30 }, { method: 'email', minutes: 60 }] }
  }, CONFIG.CALENDARIO, { conferenceDataVersion: 1, sendUpdates: 'all' });

  const pontos = (ev.conferenceData && ev.conferenceData.entryPoints) || [];
  const video = pontos.filter(p => p.entryPointType === 'video')[0];
  const meet = ev.hangoutLink || (video && video.uri) || '';
  const quando = Utilities.formatDate(ini, CONFIG.FUSO, "dd/MM/yyyy 'às' HH:mm");

  salvar_(d, { quando: quando, meet: meet });
  return { ok: true, meet: meet, quando: quando };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
