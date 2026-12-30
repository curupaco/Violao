import type { MaterialCategory, MaterialDefinition } from '../types/material';

export const MATERIAL_CATEGORY_LABELS: Record<MaterialCategory, string> = {
  iniciantes: 'Iniciantes',
  tecnica: 'Técnica',
  teoria: 'Teoria e Ouvido',
  cifras: 'Cifras e Repertório',
};

export const MATERIAL_CATEGORY_ORDER: MaterialCategory[] = [
  'iniciantes',
  'tecnica',
  'teoria',
  'cifras',
];

export const MATERIALS: MaterialDefinition[] = [
  {
    id: '01-600-cifras-iniciantes',
    order: 1,
    title: '600 Cifras para Iniciantes (300cifras)',
    author: '300cifras.net',
    category: 'cifras',
    pages: 863,
    fileSizeLabel: '6,6 MB',
    filePath: '/materials/01-600-cifras-iniciantes.pdf',
    downloadFilename: '600 Cifras para Iniciantes (300cifras).pdf',
    description:
      'Coletânea de 600 cifras de músicas populares adaptadas sem pestana, com batidas indicadas, substituição de acordes, índice por artista e agrupamento por quantidade de acordes.',
    topics: ['cifras', 'sem pestana', 'batidas', 'repertório', 'iniciantes'],
  },
  {
    id: '02-allan-sales-apostila-violao',
    order: 2,
    title: 'Apostila de Violão (1º ao 4º nível)',
    author: 'Allan Sales',
    category: 'iniciantes',
    pages: 46,
    fileSizeLabel: '1,1 MB',
    filePath: '/materials/02-allan-sales-apostila-violao.pdf',
    downloadFilename: 'Allan Sales - Apostila de Violão (1º ao 4º nível).pdf',
    description:
      'Curso progressivo em 4 níveis: partes do violão, postura, notas musicais, acordes, leitura e cifragem, escalas, campos harmônicos, transposição, exercícios e repertório.',
    topics: ['postura', 'acordes', 'escalas', 'campo harmônico', 'transposição'],
  },
  {
    id: '03-coletanea-dicas-iniciantes',
    order: 3,
    title: 'Coletânea de Dicas para Iniciantes (fóruns e links)',
    author: 'Coletânea',
    category: 'iniciantes',
    pages: 39,
    fileSizeLabel: '1,3 MB',
    filePath: '/materials/03-coletanea-dicas-iniciantes.pdf',
    downloadFilename: 'Coletânea de Dicas para Iniciantes (fóruns e links).pdf',
    description:
      'Reunião de postagens e referências para quem está começando: escolha de instrumento, postura, afinação, leitura de cifras e tablaturas, pestana, técnica e improvisação.',
    topics: ['dicas', 'tablatura', 'pestana', 'afinação', 'improvisação'],
  },
  {
    id: '04-curso-violao-iniciante',
    order: 4,
    title: 'Curso de Violão Iniciante (melodias, escalas, acordes e cifras)',
    author: 'Curso Ilustrado',
    category: 'iniciantes',
    pages: 141,
    fileSizeLabel: '11 MB',
    filePath: '/materials/04-curso-violao-iniciante.pdf',
    downloadFilename:
      'Curso de Violão Iniciante (melodias, escalas, acordes e cifras).pdf',
    description:
      'Apostila ilustrada em fases: começa com melodias no braço por código numérico de corda e casa, passa para digitação, escalas, troca de acordes e cifras populares.',
    topics: ['melodias', 'digitação', 'escalas', 'troca de acordes', 'cifras'],
    isScanned: true,
  },
  {
    id: '05-diego-junges-violao-basico',
    order: 5,
    title: 'Curso de Violão Básico',
    author: 'Diego Junges',
    category: 'iniciantes',
    pages: 37,
    fileSizeLabel: '3,1 MB',
    filePath: '/materials/05-diego-junges-violao-basico.pdf',
    downloadFilename: 'Diego Junges - Curso de Violão Básico.pdf',
    description:
      'Método para iniciantes com rotina de estudos, escolha do violão, postura, notas, cordas, afinação, palheta, tempo e compasso, ritmos, dicionário de acordes e músicas.',
    topics: ['rotina', 'ritmos', 'compasso', 'dicionário de acordes', 'palheta'],
  },
  {
    id: '06-exercicios-tecnicos-violao',
    order: 6,
    title: 'Exercícios Técnicos para Violão (mãos direita e esquerda)',
    author: 'Ficha Técnica',
    category: 'tecnica',
    pages: 3,
    fileSizeLabel: '42 KB',
    filePath: '/materials/06-exercicios-tecnicos-violao.pdf',
    downloadFilename:
      'Exercícios Técnicos para Violão (mãos direita e esquerda).pdf',
    description:
      'Ficha direta de técnica: alternância de dedos da mão direita com polegar fixo na 6ª corda, digitação casa por casa na mão esquerda e coordenação das duas mãos.',
    topics: ['mão direita', 'mão esquerda', '1-2-3-4', 'polegar', 'coordenação'],
  },
  {
    id: '07-giovani-furlan-tocar-de-ouvido',
    order: 7,
    title: 'Como Tocar Violão de Ouvido',
    author: 'Giovani Furlan',
    category: 'teoria',
    pages: 46,
    fileSizeLabel: '11 MB',
    filePath: '/materials/07-giovani-furlan-tocar-de-ouvido.pdf',
    downloadFilename: 'Giovani Furlan - Como Tocar Violão de Ouvido.pdf',
    description:
      'Método ilustrado para tocar de ouvido: notas no braço, escala cromática e maior, metrônomo, intervalos, formação de acordes maiores e menores, pestana, campos harmônicos e CAGED.',
    topics: ['tocar de ouvido', 'intervalos', 'campo harmônico', 'CAGED', 'pestana'],
  },
  {
    id: '08-henrique-pinto-iniciacao-vol-1',
    order: 8,
    title: 'Iniciação ao Violão Vol. 1',
    author: 'Henrique Pinto',
    category: 'tecnica',
    pages: 60,
    fileSizeLabel: '3,4 MB',
    filePath: '/materials/08-henrique-pinto-iniciacao-vol-1.pdf',
    downloadFilename: 'Henrique Pinto - Iniciação ao Violão Vol. 1.pdf',
    description:
      'Método clássico em português e espanhol: postura, preparo das mãos direita e esquerda, notas naturais e alteradas nas seis cordas, ligado, pestana e estudos melódicos.',
    topics: ['violão clássico', 'ligado', 'pestana', 'leitura', 'estudos'],
  },
  {
    id: '09-leo-monteiro-modulo-1',
    order: 9,
    title: 'Módulo I (teoria e 60 músicas com 1 e 2 acordes)',
    author: 'Léo Monteiro',
    category: 'cifras',
    pages: 138,
    fileSizeLabel: '2,8 MB',
    filePath: '/materials/09-leo-monteiro-modulo-1.pdf',
    downloadFilename:
      'Léo Monteiro - Módulo I (teoria e 60 músicas com 1 e 2 acordes).pdf',
    description:
      'Teoria descomplicada para iniciantes (notas, escalas, campo harmônico, tablaturas, ligado, staccato e abafado), solos fáceis e mais de 60 músicas com 1 e 2 acordes.',
    topics: ['1 e 2 acordes', 'solos fáceis', 'tablatura', 'teoria', 'repertório'],
  },
  {
    id: '10-marcelo-mello-violao-guitarra-vol-1',
    order: 10,
    title: 'Apostila de Violão e Guitarra Vol. 1',
    author: 'Marcelo Mello',
    category: 'teoria',
    pages: 78,
    fileSizeLabel: '7,3 MB',
    filePath: '/materials/10-marcelo-mello-violao-guitarra-vol-1.pdf',
    downloadFilename:
      'Marcelo Mello - Apostila de Violão e Guitarra Vol. 1.pdf',
    description:
      'Material didático completo: teoria musical, leitura de partituras e tablaturas, afinação, digitação, técnicas, harmonia, formação de acordes, CAGED, improvisação e apêndices.',
    topics: ['harmonia', 'partitura', 'tablatura', 'CAGED', 'improvisação'],
  },
  {
    id: '11-marcelo-mello-exercicios-violao-2',
    order: 11,
    title: 'Exercícios de Violão II (ETE Ourinhos)',
    author: 'Marcelo Mello',
    category: 'tecnica',
    pages: 14,
    fileSizeLabel: '481 KB',
    filePath: '/materials/11-marcelo-mello-exercicios-violao-2.pdf',
    downloadFilename:
      'Marcelo Mello - Exercícios de Violão II (ETE Ourinhos).pdf',
    description:
      'Caderno técnico de exercícios: dedilhados, expansão e mudança de posição da mão esquerda, construção e sequências de acordes e exercícios no sistema CAGED.',
    topics: ['dedilhado', 'expansão', 'mudança de posição', 'CAGED', 'acordes'],
  },
  {
    id: '12-marcelo-aragao-violao-popular',
    order: 12,
    title: 'Violão Popular para Iniciantes (monografia)',
    author: 'Marcelo Moraes de Aragão',
    category: 'teoria',
    pages: 47,
    fileSizeLabel: '934 KB',
    filePath: '/materials/12-marcelo-aragao-violao-popular.pdf',
    downloadFilename:
      'Marcelo Moraes de Aragão - Violão Popular para Iniciantes (monografia).pdf',
    description:
      'Monografia sobre ensino de violão popular: atalhos práticos de postura, afinação e mãos, estratégias didáticas, repertório progressivo, uso da voz e improvisação.',
    topics: ['didática', 'violão popular', 'postura', 'improvisação', 'voz'],
  },
];

export function getMaterialById(id: string): MaterialDefinition | undefined {
  return MATERIALS.find((m) => m.id === id);
}
