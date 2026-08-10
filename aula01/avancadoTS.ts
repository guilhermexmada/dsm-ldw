// 1. type -> cria tipos personalizados
type CategoriaUsuario = "premium" | "vip" | "regular"
type ChaveDeAcesso = string | number

let categoria: CategoriaUsuario = "premium" // autocompletar do vs code já mostra as opções do novo tipo
let chave: ChaveDeAcesso = "ad32r320"
chave = 1932109

// 2. Interfaces (define o formato de objetos JS)
interface Endereco {
    cidade: string;
    estado: string;
    cep?: string;
}
interface Aluno {
    readonly id: string; // campo somente leitura (não pode ter seu conteúdo alterado)
    nome: string;
    // pode reutilizar tipos personalizadas
    categoria: CategoriaUsuario;
    endereco: Endereco;
}

const aluno01: Aluno = {
    id: 'dsm-001',
    nome: 'Amanda',
    categoria: "vip",
    endereco: {
        cidade: "Registro",
        estado: "SP"
    }
}

console.log(aluno01)