// 1. Desestruturação -> "retirar apenas o desejado"

const usuario = {
    nome : "Xmada",
    idade : 20,
    curso : "DSM",
    endereco : {
        cidade : "Registro",
        estado: "SP",
    }
};

// forma antiga 
console.log("Antigo: ", usuario.nome);

// forma moderna
const { nome, curso, endereco: {cidade}} = usuario;
console.log(`Desestruturado: ${nome} - ${curso} - ${cidade}`);

const cores = ["#ff0000", "#00ff00", "#0000ff"];
const [vermelho, verde] = cores;

console.log(`Desestruturado: ${vermelho} - ${verde}`);

// 2. Spred e Rest operators

// Spread -> copia e personaliza um objeto
const configOriginal = { tema: "dark", idioma: "pt-br"};
const configUsuario = { ...configOriginal, fonte: "Fira Code"};
console.log("Spread: ", configUsuario);

// Rest -> anula itens restantes em um array
function somarValores(primeiro, ...resto){ // ...resto -> guarda do 2º ao último parâmetro
    return primeiro + resto.reduce((acc, val) => acc + val, 0); // reduce opera cada parâmetro, 'como se fosse um for'
};
console.log("Rest: ", somarValores(10,20,30,40 /*, n */));

// 3. Funções Assíncronas
const buscarDadosDoBanco = () => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const sucesso = true;
            if(sucesso){
                resolve({ status: 200, dados: ["React", "TypeScript", "Vite"]})
            } else {
                reject("Erro na conexão com o banco de dados")
            }
        }, 1000);
    })
}

async function processarDados(){
    try {
        console.log("\n[fun async] 1. Iniciando busca de dados...")
        const resposta = await buscarDadosDoBanco()
        console.log("\n[fun async] 2. Dados obtidos com sucesso: ", resposta.dados)
    } catch (error) {
        console.log("Erro ao buscar dados no banco: ", error)
    }
}

console.log("\n[Global] A. Antes de disparar a função assíncrona ...")

processarDados()

console.log("\n[Global] B. Disparado!")