// Gerador determinístico do horóscopo diário.
// O mesmo signo na mesma data sempre produz o mesmo texto, sem servidor nem API.

export const SIGNOS = [
  { id: "aries",       nome: "Áries",       simbolo: "♈", inicio: [3, 21],  fim: [4, 19],  elemento: "Fogo" },
  { id: "touro",       nome: "Touro",       simbolo: "♉", inicio: [4, 20],  fim: [5, 20],  elemento: "Terra" },
  { id: "gemeos",      nome: "Gêmeos",      simbolo: "♊", inicio: [5, 21],  fim: [6, 20],  elemento: "Ar" },
  { id: "cancer",      nome: "Câncer",      simbolo: "♋", inicio: [6, 21],  fim: [7, 22],  elemento: "Água" },
  { id: "leao",        nome: "Leão",        simbolo: "♌", inicio: [7, 23],  fim: [8, 22],  elemento: "Fogo" },
  { id: "virgem",      nome: "Virgem",      simbolo: "♍", inicio: [8, 23],  fim: [9, 22],  elemento: "Terra" },
  { id: "libra",       nome: "Libra",       simbolo: "♎", inicio: [9, 23],  fim: [10, 22], elemento: "Ar" },
  { id: "escorpiao",   nome: "Escorpião",   simbolo: "♏", inicio: [10, 23], fim: [11, 21], elemento: "Água" },
  { id: "sagitario",   nome: "Sagitário",   simbolo: "♐", inicio: [11, 22], fim: [12, 21], elemento: "Fogo" },
  { id: "capricornio", nome: "Capricórnio", simbolo: "♑", inicio: [12, 22], fim: [1, 19],  elemento: "Terra" },
  { id: "aquario",     nome: "Aquário",     simbolo: "♒", inicio: [1, 20],  fim: [2, 18],  elemento: "Ar" },
  { id: "peixes",      nome: "Peixes",      simbolo: "♓", inicio: [2, 19],  fim: [3, 20],  elemento: "Água" },
];

const ABERTURAS = [
  "O dia começa com uma energia de renovação para você.",
  "A Lua favorece decisões tomadas com calma hoje.",
  "Mercúrio ilumina sua comunicação neste dia.",
  "Vênus traz leveza para as suas relações.",
  "Marte dá o impulso que faltava para tirar planos do papel.",
  "Júpiter amplia suas oportunidades, fique atento aos sinais.",
  "Saturno pede disciplina e recompensa a constância.",
  "O Sol destaca seus talentos naturais hoje.",
  "Uma configuração tranquila no céu convida à reflexão.",
  "O dia traz movimento e algumas surpresas agradáveis.",
];

const GERAL = [
  "Bom momento para organizar pendências e abrir espaço para o novo.",
  "Confie na sua intuição antes de responder a pedidos inesperados.",
  "Pequenas conquistas vão somar mais do que você imagina.",
  "Evite discussões desnecessárias e guarde energia para o que importa.",
  "Uma conversa franca pode resolver um impasse antigo.",
  "Arrisque um caminho diferente na rotina, ele pode render boas ideias.",
  "Seu bom humor será contagiante e abrirá portas.",
  "Cuidado com a pressa: revisar os detalhes evita retrabalho.",
  "Alguém próximo pode precisar do seu apoio, esteja disponível.",
  "É hora de reconhecer o quanto você já avançou.",
];

const AMOR = [
  "No amor, gestos simples falam mais alto que grandes declarações.",
  "Quem está solteiro pode se surpreender com um reencontro.",
  "A relação ganha força quando vocês planejam algo juntos.",
  "Evite cobranças e aposte no diálogo carinhoso.",
  "Um convite inesperado pode mexer com o seu coração.",
  "Dedique tempo de qualidade a quem você ama.",
  "Ciúmes não combinam com o clima do dia, prefira a confiança.",
  "A sedução está em alta, aproveite para se mostrar.",
];

const TRABALHO = [
  "No trabalho, sua dedicação será notada por quem decide.",
  "Boa fase para negociar prazos e valores.",
  "Parcerias rendem mais do que esforços solitários agora.",
  "Revise contas e evite gastos por impulso.",
  "Uma ideia criativa pode resolver um problema da equipe.",
  "Organize a agenda para não se sobrecarregar.",
  "Estudos e cursos estão favorecidos.",
  "Uma oportunidade pode aparecer por indicação de um conhecido.",
];

const SAUDE = [
  "Para a saúde, beba mais água e faça pausas ao longo do dia.",
  "Uma caminhada ao ar livre vai renovar suas energias.",
  "Durma bem: o descanso será seu maior aliado.",
  "Atenção à postura e aos ombros tensos.",
  "Alimentação leve ajuda a manter o ânimo em alta.",
  "Reserve alguns minutos para respirar fundo e desacelerar.",
  "Atividades que você gosta fazem bem para corpo e mente.",
];

const CORES = [
  "Azul", "Verde", "Amarelo", "Vermelho", "Lilás", "Branco",
  "Laranja", "Rosa", "Dourado", "Prata", "Turquesa", "Vinho",
];

// Hash de string para inteiro de 32 bits (FNV-1a).
function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// PRNG simples e determinístico (mulberry32).
function gerador(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function chaveData(data) {
  const y = data.getFullYear();
  const m = String(data.getMonth() + 1).padStart(2, "0");
  const d = String(data.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function horoscopo(signoId, data) {
  const rnd = gerador(hash(`${chaveData(data)}|${signoId}`));
  const pick = (lista) => lista[Math.floor(rnd() * lista.length)];
  const outros = SIGNOS.filter((s) => s.id !== signoId);

  return {
    geral: `${pick(ABERTURAS)} ${pick(GERAL)}`,
    amor: pick(AMOR),
    trabalho: pick(TRABALHO),
    saude: pick(SAUDE),
    numero: 1 + Math.floor(rnd() * 60),
    cor: pick(CORES),
    combina: pick(outros).nome,
    humor: 1 + Math.floor(rnd() * 5), // 1 a 5 estrelas
  };
}

export function signoPorData(mes, dia) {
  return SIGNOS.find(({ inicio, fim }) => {
    const [mi, di] = inicio;
    const [mf, df] = fim;
    if (mi <= mf) {
      return (mes === mi && dia >= di) || (mes === mf && dia <= df) || (mes > mi && mes < mf);
    }
    // Capricórnio atravessa a virada do ano.
    return (mes === mi && dia >= di) || (mes === mf && dia <= df);
  });
}

export function periodo(signo) {
  const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const fmt = ([m, d]) => `${d} ${meses[m - 1]}`;
  return `${fmt(signo.inicio)} – ${fmt(signo.fim)}`;
}
