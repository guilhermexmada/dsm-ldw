// 1. Tipagem implícita
let nomeEstudante = "Matheus"
// nomeEstudante = 400 (gera erro ao tentar mudar string para number!)

// 2. Tipagem explícita
let matriculado: boolean = true
let idadeAluno: number = 20
let habilidades: string[] = ["HTML", "CSS", "JS"]
let habilidades2: Array<string> = ["NODE", "VITE", "TS"]
let notas: Array<number> = [8.0, 7.5, 9.0]

// 3. Tipo 'any' (apenas em emergências; sempre corrigir tipo no futuro)
let dadoQualquer: any = "Texto"
dadoQualquer = 100
dadoQualquer = false

// 4. Tipagem em funções (tanto no parâmetro quanto no retorno)
function calcularMedia(nota1: number, nota2: number): number {
    let media: number = (nota1 + nota2) / 2
    // return 'Texto' (gera erro ao tentar retornar outro tipo!)
    return media
}

const mediaFinal = calcularMedia(notas[0], notas[1])
console.log(`Média do aluno: ${mediaFinal}`)

// 5. Parâmetros opcionais (utilizar interrogação antes da tipagems)
function exibirPerfil(nome: string, idade?: number): string {
    if (idade !== undefined) {
        return `Nome: ${nome} | Idade: ${idade}`
    }
    return `Nome: ${nome}`
}

console.log(exibirPerfil("Julia"))
console.log(exibirPerfil("Mateus", 22))