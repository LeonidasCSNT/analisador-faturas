import { semAcento } from './texto'

export type Grupo = 'necessidade' | 'escolha' | 'custo' | 'indefinido'

export interface Categoria {
  id: string
  nome: string
  grupo: Grupo
  exemplos: string
}

export const CATEGORIAS: Categoria[] = [
  { id: 'mercado', nome: 'Mercado', grupo: 'necessidade', exemplos: 'supermercado, padaria, açougue, feira' },
  { id: 'contas', nome: 'Casa e contas', grupo: 'necessidade', exemplos: 'luz, água, internet, celular, seguro' },
  { id: 'saude', nome: 'Saúde', grupo: 'necessidade', exemplos: 'farmácia, médico, exames, plano de saúde' },
  { id: 'transporte', nome: 'Transporte', grupo: 'necessidade', exemplos: 'combustível, aplicativo de carro, ônibus, estacionamento' },
  { id: 'educacao', nome: 'Educação', grupo: 'necessidade', exemplos: 'escola, curso, livros, papelaria' },
  { id: 'restaurante', nome: 'Restaurantes e entregas', grupo: 'escolha', exemplos: 'restaurante, lanchonete, comida por aplicativo' },
  { id: 'lazer', nome: 'Lazer', grupo: 'escolha', exemplos: 'cinema, shows, bares, jogos, academia' },
  { id: 'assinaturas', nome: 'Assinaturas', grupo: 'escolha', exemplos: 'filmes, música e serviços cobrados todo mês' },
  { id: 'viagem', nome: 'Viagem', grupo: 'escolha', exemplos: 'passagem, hotel, aluguel de carro' },
  { id: 'vestuario', nome: 'Roupas e beleza', grupo: 'escolha', exemplos: 'roupas, calçados, salão, cosméticos' },
  { id: 'eletro', nome: 'Móveis e eletrônicos', grupo: 'escolha', exemplos: 'celular, eletrodomésticos, móveis, material de construção' },
  { id: 'pets', nome: 'Animais de estimação', grupo: 'necessidade', exemplos: 'ração, veterinário, banho e tosa' },
  { id: 'lojas', nome: 'Lojas e sites variados', grupo: 'escolha', exemplos: 'sites que vendem de tudo e lojas de departamento' },
  { id: 'taxas', nome: 'Juros e taxas', grupo: 'custo', exemplos: 'juros, multa, IOF, anuidade' },
  { id: 'outros', nome: 'Sem categoria', grupo: 'indefinido', exemplos: 'o que o aplicativo não soube classificar' },
]

export const NOMES_DE_GRUPO: Record<Grupo, string> = {
  necessidade: 'Necessidades',
  escolha: 'Lazer e escolhas',
  custo: 'Custo do próprio cartão',
  indefinido: 'Sem categoria',
}

export const categoriaPorId = (id: string) => CATEGORIAS.find((c) => c.id === id) ?? CATEGORIAS.at(-1)!

// A ordem importa: o primeiro padrão que combina vence. Textos já sem acento e em minúsculas.
const PALAVRAS: [string, RegExp][] = [
  ['restaurante', /uber\s*\*?\s*eats|ifood|\bifd\b|rappi|ze delivery|aiqfome|restaur|lanch|pizz|hambur|burger|mc ?donald|bk brasil|subway|habibs|outback|madero|coco bambu|spoleto|giraffas|churrasc|sushi|temaki|cafeteria|\bcafe\b|starbucks|acai|sorvet|pastel|esfiha|doceria|confeitaria|cacau show|gastrono|cantina|bistro|marmit/],
  ['assinaturas', /netflix|spotify|disney|hbo|\bmax\.com|prime video|amazon ?prime|globoplay|deezer|youtube|apple\.com|itunes|google ?(one|storage|play)|icloud|paramount|crunchyroll|microsoft|office ?365|canva|openai|chatgpt|claude|anthropic|adobe|dropbox|kindle unl|audible|telecine|premiere|assinatura|clube/],
  ['pets', /\bpets?\b|pet ?shop|petz|cobasi|petlove|veterin|\bracao|racoes/],
  ['saude', /farma|drog(a|asil|aria)|\braia\b|pague menos|panvel|ultrafarma|hospital|clinic|medic|laborat|odont|dentis|fleury|\bdasa\b|unimed|hapvida|amil\b|psicolog|fisiot|otica|saude|exame/],
  ['mercado', /mercado livre|mercadolivre|mercado ?pago|mercpago|\bmeli\b/], // tratado abaixo
  ['mercado', /supermerc|\bmercad(o|inho|ao)\b|\bsuper\b|hiper|atacad|assai|carrefour|pao de acucar|\bextra\b|\bbig\b|guanabara|mundial|zona sul|sams? club|makro|\bdia\b|st marche|oba horti|hortifrut|sacolao|\bfeira\b|acougue|padaria|panific|mercearia|emporio|quitanda|condor|angeloni|bistek|savegnago|tenda|prezunic|\bcomper\b|bretas|epa super|verdemar|zaffari|muffato|\bgbarbosa|bompreco/],
  ['transporte', /\buber\b|uber ?(trip|do brasil)|\b99 ?(app|pop|tec|taxi|\*)|^99\b|cabify|taxi|\bposto\b|auto ?posto|combust|gasolin|\bshell\b|ipiranga|petrobras|\bbr mania|ale combust|estacion|estapar|parking|sem parar|conectcar|veloe|move ?mais|pedagio|\bmetro\b|cptm|bilhete unico|riocard|\bonibus|autopass|oficina|auto ?pecas|autopecas|pneu|mecanic|lava ?(jato|rapido)|detran|localiza meoo|bike/],
  ['viagem', /latam|\bgol\b|gol linhas|azul linhas|\bazul\b|\btam\b|airline|airbnb|booking|hotel|hoteis|pousada|resort|decolar|\bcvc\b|123 ?milhas|max ?milhas|hurb|localiza|movida|unidas|\btrip\.com|expedia|buser|clickbus|viagen|viagem|turismo|passagem|aeroporto|duty free|dufry/],
  ['educacao', /escola|colegio|faculd|universi|\bcurso|udemy|alura|coursera|hotmart|duolingo|\bwizard|cna idiomas|cultura inglesa|idiomas|livrar|papelar|kalunga|saraiva|estacio|unopar|anhanguera|educa/],
  ['contas', /enel|light s|cemig|copel|cpfl|celesc|neoenergia|coelba|celpe|equatorial|energisa|elektro|sabesp|cedae|copasa|sanepar|embasa|caesb|saneamento|comgas|ultragaz|liquigas|\bgas\b|\bvivo\b|\bclaro\b|\btim\b|\boi\b|\bnet\b|\bsky\b|telefon|internet|telecom|condomin|aluguel|quinto ?andar|imobili|seguro|porto ?seg|azul seg|tokio|allianz|iptu|diarista|faxina|lavander/],
  ['lazer', /cinema|cinemark|kinoplex|\buci\b|ingresso|sympla|eventim|ticket|teatro|\bshow|\bbar\b|\bpub\b|boteco|choperia|cervej|adega|steam|playstation|\bpsn\b|xbox|nintendo|epic games|riot|\bgame|parque|\bclube\b|academia|smart ?fit|bluefit|bodytech|gympass|wellhub|totalpass|loteria|brinquedo|ri happy|museu|\bfestas?\b/],
  ['vestuario', /renner|\bc ?& ?a\b|\bcea\b|riachuelo|marisa|zara|\bh&m|shein|hering|arezzo|calcad|sapat|centauro|netshoes|nike|adidas|\bpuma\b|decathlon|dafiti|zattini|\broupa|\bmoda|boutique|modas|confec|joalher|vivara|pandora|boticario|natura|\bavon\b|sephora|beleza|salao|cabel|barbe|manicure|estetic|cosmet|perfum/],
  ['eletro', /casas bahia|ponto ?(frio|\.com)|fast ?shop|kabum|pichau|terabyte|\bdell\b|samsung|apple store|iplace|motorola|lenovo|electrolux|brastemp|consul|tok ?(&|e)? ?stok|mobly|madeira ?madeira|etna|leroy|telhanorte|c&c|\bmovei|moveis|eletro|celular|colch|construc|ferragen|ferrament|camicado|tintas/],
  ['lojas', /mercado ?livre|mercadolivre|\bmeli\b|amazon|\bamzn|shopee|aliexpress|magalu|magazine ?lui|americanas|submarino|shoptime|\btemu\b|havan|pernambucanas|daiso|multicoisas|\bmagazine\b|enjoei|\bolx\b|\belo7/],
  ['taxas', /anuidade|\biof\b|juros|multa|encargo|tarifa|parcelamento (de |da )?fatura|\bsaque\b/],
]

/** Classificação que alguns bancos (o Itaú, por exemplo) imprimem embaixo da compra. */
const CLASSIFICACAO_DO_BANCO: [RegExp, string][] = [
  [/^supermercad/, 'mercado'], [/^alimentacao/, 'restaurante'], [/^restaurante/, 'restaurante'],
  [/^saude|^farmacia/, 'saude'], [/^veiculo|^transporte|^posto/, 'transporte'],
  [/^vestuario/, 'vestuario'], [/^educacao/, 'educacao'], [/^turismo|^viagem/, 'viagem'],
  [/^lazer|^hobby/, 'lazer'], [/^moradia|^servicos? publico/, 'contas'], [/^eletr/, 'eletro'],
]

export function categoriaDoBanco(texto: string): string | null {
  const t = semAcento(texto)
  return CLASSIFICACAO_DO_BANCO.find(([r]) => r.test(t))?.[1] ?? null
}

export function sugerirCategoria(descricao: string): string {
  const t = semAcento(descricao)
  for (const [categoria, padrao] of PALAVRAS) {
    if (!padrao.test(t)) continue
    // "Mercado Livre" e "Mercado Pago" têm "mercado" no nome, mas não são supermercado.
    if (/mercado ?livre|\bmeli\b/.test(t)) return 'lojas'
    if (/mercado ?pago|mercpago/.test(t)) {
      const resto = descricao.replace(/mercado ?pago|mercpago/gi, '')
      return resto.trim().length > 2 ? sugerirCategoria(resto) : 'outros'
    }
    return categoria
  }
  return 'outros'
}

/** Chave usada para aplicar a mesma correção a todas as compras do mesmo lugar. */
export function chaveDoLugar(descricao: string): string {
  return semAcento(descricao).replace(/\d+/g, ' ').replace(/[^a-z& ]+/g, ' ').replace(/\s+/g, ' ').trim()
}
