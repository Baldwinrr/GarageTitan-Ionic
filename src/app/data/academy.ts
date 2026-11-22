export interface Language {
  readonly id: string;
  readonly name: string;
  readonly mark: string;
  readonly area: string;
  readonly intro: string;
  readonly definition: string;
}

export const participant = {
  name: 'Participante de demostración',
  initials: 'GT',
  enrollment: 'Reservada',
  subject: 'Programación de Dispositivos Móviles',
  university: 'Universidad Abierta para Adultos (UAPA)',
  modality: 'Trabajo individual',
} as const;

export const languages: readonly Language[] = [
  { id: 'java', name: 'Java', mark: 'Ja', area: 'JVM · Tipado estático',
    intro: 'Aplicaciones empresariales y ecosistema JVM.',
    definition: 'Lenguaje de tipado estático y orientado a objetos. Su compilador genera bytecode que ejecuta la máquina virtual de Java (JVM), lo que permite usar el mismo programa en plataformas con una JVM compatible.' },
  { id: 'kotlin', name: 'Kotlin', mark: 'Kt', area: 'Android · JVM',
    intro: 'Desarrollo Android con código expresivo.',
    definition: 'Lenguaje de tipado estático que distingue referencias anulables. En Android y la JVM puede interoperar con Java. También puede compilar a JavaScript y a código nativo mediante otros destinos.' },
  { id: 'python', name: 'Python', mark: 'Py', area: 'Datos · Automatización',
    intro: 'Análisis de datos, scripts y servicios web.',
    definition: 'Lenguaje de propósito general con tipado dinámico y bloques definidos por indentación. Se emplea en automatización, ciencia de datos y aplicaciones web, con bibliotecas para cada área.' },
  { id: 'javascript', name: 'JavaScript', mark: 'JS', area: 'Web · Eventos',
    intro: 'Interacción en el navegador y servicios en Node.js.',
    definition: 'Lenguaje dinámico estandarizado como ECMAScript. En el navegador responde a eventos y modifica el DOM mediante las API web. También se ejecuta fuera del navegador en entornos como Node.js.' },
  { id: 'csharp', name: 'C#', mark: 'C#', area: '.NET · Tipado estático',
    intro: 'Aplicaciones multiplataforma sobre .NET.',
    definition: 'Lenguaje de propósito general con tipado estático que se utiliza en .NET. Combina orientación a objetos, genéricos y asincronía para desarrollar servicios, aplicaciones de escritorio y juegos.' },
];
