import {
    AcessoIndiceVariavel,
    AcessoMetodoOuPropriedade,
    Agrupamento,
    Atribuir,
    Binario,
    Chamada,
    Constante,
    DefinirValor,
    FimPara,
    FuncaoConstruto,
    Isto,
    Leia,
    Literal,
    Logico,
    Unario,
    Variavel,
    Vetor,
} from '@designliquido/delegua/construtos';
import {
    Bloco,
    Classe,
    Const,
    ConstMultiplo,
    Continua,
    Declaracao,
    Enquanto,
    Escolha,
    Escreva,
    EscrevaMesmaLinha,
    Expressao,
    FuncaoDeclaracao,
    Para,
    ParaCada,
    PropriedadeClasse,
    Retorna,
    Se,
    Sustar,
    Var,
} from '@designliquido/delegua/declaracoes';
import { ConstrutoInterface, SimboloInterface, TradutorInterface } from '@designliquido/delegua/interfaces';

import { LeiaInteiro, LeiaInteiros, LeiaReal, LeiaReais, LeiaTexto, LeiaTextos } from '../construtos';
import { AliasTipo, ParaEmGere, ParaGere, ReatribuicaoVariavel } from '../declaracoes';

import tiposDeSimbolos from '../tipos-de-simbolos/lexico-regular';

/**
 * Tradutor Reverso de Potigol para Delégua.
 * Recebe a árvore sintática gerada pelo `AvaliadorSintaticoPotigol`
 * e produz código-fonte equivalente em Delégua.
 */
export class TradutorReversoPotigol implements TradutorInterface<Declaracao> {
    indentacao: number = 0;

    // #region Operadores

    traduzirSimboloOperador(operador: SimboloInterface): string {
        switch (operador.tipo) {
            case tiposDeSimbolos.ADICAO:
                return '+';
            case tiposDeSimbolos.DIFERENTE:
                return '!=';
            case tiposDeSimbolos.DIVISAO:
                return '/';
            case tiposDeSimbolos.DIVISAO_INTEIRA:
                // Em Potigol `div`; em Delégua `\`
                return '\\';
            case tiposDeSimbolos.E:
                return 'e';
            case tiposDeSimbolos.EXPONENCIACAO:
                return '**';
            case tiposDeSimbolos.IGUAL:
                return '=';
            case tiposDeSimbolos.IGUAL_IGUAL:
                return '==';
            case tiposDeSimbolos.MAIOR:
                return '>';
            case tiposDeSimbolos.MAIOR_IGUAL:
                return '>=';
            case tiposDeSimbolos.MENOR:
                return '<';
            case tiposDeSimbolos.MENOR_IGUAL:
                return '<=';
            case tiposDeSimbolos.MODULO:
                return '%';
            case tiposDeSimbolos.MULTIPLICACAO:
                return '*';
            case tiposDeSimbolos.NEGACAO:
                return '!';
            case tiposDeSimbolos.OU:
                return 'ou';
            case tiposDeSimbolos.SUBTRACAO:
                return '-';
            default:
                return operador.lexema;
        }
    }

    // #endregion

    // #region Construtos

    traduzirConstrutoAgrupamento(agrupamento: Agrupamento): string {
        return (
            '(' +
            this.dicionarioConstrutos.get(agrupamento.expressao.constructor)(agrupamento.expressao) +
            ')'
        );
    }

    traduzirConstrutoAtribuir(atribuir: Atribuir): string {
        const alvo = this.dicionarioConstrutos.get(atribuir.alvo.constructor)(atribuir.alvo);
        let valor: string;
        if (atribuir.simboloOperador && atribuir.valor.constructor === Binario) {
            valor = this.dicionarioConstrutos.get((atribuir.valor as Binario).direita.constructor)(
                (atribuir.valor as Binario).direita
            );
        } else {
            valor = this.dicionarioConstrutos.get(atribuir.valor.constructor)(atribuir.valor);
        }
        const operador = atribuir.simboloOperador?.lexema || ':=';
        return `${alvo} ${operador} ${valor}`;
    }

    traduzirConstrutoBinario(binario: Binario): string {
        const esquerda = this.dicionarioConstrutos.get(binario.esquerda.constructor)(binario.esquerda);
        const operador = this.traduzirSimboloOperador(binario.operador);
        const direita = this.dicionarioConstrutos.get(binario.direita.constructor)(binario.direita);
        return `${esquerda} ${operador} ${direita}`;
    }

    traduzirConstrutoChamada(chamada: Chamada): string {
        const entidade = this.dicionarioConstrutos.get(chamada.entidadeChamada.constructor)(
            chamada.entidadeChamada,
            chamada.argumentos
        );
        return entidade;
    }

    traduzirConstrutoDefinirValor(definirValor: DefinirValor): string {
        const objeto =
            definirValor.objeto instanceof Isto
                ? 'isto'
                : this.dicionarioConstrutos.get(definirValor.objeto.constructor)(definirValor.objeto);
        return `${objeto}.${definirValor.nome.lexema} = ${this.dicionarioConstrutos.get(definirValor.valor.constructor)(definirValor.valor)}`;
    }

    traduzirConstrutoFimPara(fimPara: FimPara): string {
        return this.dicionarioDeclaracoes.get(fimPara.incremento.constructor)(fimPara.incremento);
    }

    traduzirConstrutoLiteral(literal: Literal): string {
        if (typeof literal.valor === 'string') {
            // Potigol usa {variavel} para interpolação; Delégua usa ${variavel}.
            // O lexer do Potigol já armazena o texto incluindo as chaves.
            const valorTraduzido = literal.valor.replace(/\{([^}]+)\}/g, '${$1}');
            if (valorTraduzido !== literal.valor) {
                return `\`${valorTraduzido}\``;
            }
            return `"${literal.valor}"`;
        }
        if (typeof literal.valor === 'boolean') {
            return literal.valor ? 'verdadeiro' : 'falso';
        }
        return String(literal.valor);
    }

    traduzirConstrutoLogico(logico: Logico): string {
        const esquerda = this.dicionarioConstrutos.get(logico.esquerda.constructor)(logico.esquerda);
        const operador = this.traduzirSimboloOperador(logico.operador);
        const direita = this.dicionarioConstrutos.get(logico.direita.constructor)(logico.direita);
        return `${esquerda} ${operador} ${direita}`;
    }

    traduzirConstrutoUnario(unario: Unario): string {
        const operador = this.traduzirSimboloOperador(unario.operador);
        const operando = this.dicionarioConstrutos.get(unario.operando.constructor)(unario.operando);
        return `${operador}${operando}`;
    }

    traduzirConstrutoVariavel(variavel: Variavel, argumentos?: ConstrutoInterface[]): string {
        const args = argumentos || [];
        if (args.length === 0) {
            return variavel.simbolo.lexema;
        }
        const argsResolvidos = args
            .map((a) => this.dicionarioConstrutos.get(a.constructor)(a))
            .join(', ');
        return `${variavel.simbolo.lexema}(${argsResolvidos})`;
    }

    traduzirConstrutoConstante(constante: Constante, argumentos?: ConstrutoInterface[]): string {
        const args = argumentos || [];
        if (args.length === 0) {
            return constante.simbolo.lexema;
        }
        const argsResolvidos = args
            .map((a) => this.dicionarioConstrutos.get(a.constructor)(a))
            .join(', ');
        return `${constante.simbolo.lexema}(${argsResolvidos})`;
    }

    traduzirConstrutoAcessoMetodoOuPropriedade(
        acesso: AcessoMetodoOuPropriedade,
        argumentos?: ConstrutoInterface[]
    ): string {
        const objeto = this.dicionarioConstrutos.get(acesso.objeto.constructor)(acesso.objeto);
        const nomeMetodo = acesso.simbolo.lexema;

        // Tradução de métodos de coleção / texto para equivalentes em Delégua
        const traducaoMetodo = this.traduzirMetodoPotigol(nomeMetodo, objeto, argumentos || []);
        if (traducaoMetodo !== null) {
            return traducaoMetodo;
        }

        if (!argumentos || argumentos.length === 0) {
            return `${objeto}.${nomeMetodo}`;
        }
        const argsResolvidos = argumentos
            .map((a) => this.dicionarioConstrutos.get(a.constructor)(a))
            .join(', ');
        return `${objeto}.${nomeMetodo}(${argsResolvidos})`;
    }

    /**
     * Traduz métodos específicos de Potigol para equivalentes em Delégua.
     * Retorna `null` se não houver mapeamento direto.
     */
    protected traduzirMetodoPotigol(
        nomeMetodo: string,
        objeto: string,
        argumentos: ConstrutoInterface[]
    ): string | null {
        const args = argumentos.map((a) => this.dicionarioConstrutos.get(a.constructor)(a));
        switch (nomeMetodo) {
            // Métodos comuns a Lista/Texto
            case 'tamanho':
                return `${objeto}.tamanho()`;
            case 'cabeça':
            case 'primeiro':
                return `${objeto}[0]`;
            case 'último':
                return `${objeto}[${objeto}.tamanho() - 1]`;
            case 'cauda':
                return `${objeto}.fatiar(1)`;
            case 'inverta':
                return `${objeto}.inverter()`;
            case 'ordene':
                return `${objeto}.ordenar()`;
            case 'pegue':
                return args.length > 0 ? `${objeto}.fatiar(0, ${args[0]})` : `${objeto}`;
            case 'descarte':
                return args.length > 0 ? `${objeto}.fatiar(${args[0]})` : `${objeto}`;
            case 'junte':
                return args.length > 0
                    ? `${args[0]}.juntar(${objeto})`
                    : `${objeto}.juntar("")`;
            case 'mapeie':
                return args.length > 0 ? `${objeto}.mapear(${args[0]})` : `${objeto}.mapear()`;
            case 'selecione':
            case 'filtre':
                return args.length > 0 ? `${objeto}.filtrar(${args[0]})` : `${objeto}`;
            case 'injete':
            case 'reduza':
                return args.length > 0 ? `${objeto}.reduzir(${args.join(', ')})` : `${objeto}`;
            case 'contém':
                return args.length > 0 ? `${objeto}.inclui(${args[0]})` : `${objeto}`;
            case 'maiúsculo':
                return `${objeto}.maiusculo()`;
            case 'minúsculo':
                return `${objeto}.minusculo()`;
            case 'divida':
                return args.length > 0 ? `${objeto}.dividir(${args[0]})` : `${objeto}.dividir(" ")`;
            case 'insira':
                // Não há equivalente direto; mantém como chamada
                return null;
            case 'remova':
                return args.length > 0 ? `${objeto}.remover(${args[0]})` : null;
            case 'posição':
                return args.length > 0 ? `${objeto}.posicao(${args[0]})` : null;
            case 'vazia':
                return `${objeto}.tamanho() == 0`;
            default:
                return null;
        }
    }

    traduzirConstrutoAcessoIndiceVariavel(acesso: AcessoIndiceVariavel): string {
        const entidade = this.dicionarioConstrutos.get(acesso.entidadeChamada.constructor)(
            acesso.entidadeChamada
        );
        const indice = this.dicionarioConstrutos.get(acesso.indice.constructor)(acesso.indice);
        return `${entidade}[${indice}]`;
    }

    traduzirFuncaoConstruto(funcao: FuncaoConstruto): string {
        const params = funcao.parametros.map((p) => p.nome.lexema).join(', ');
        const corpo = this.logicaComumBlocoEscopo(funcao.corpo);
        return `função(${params}) ${corpo}`;
    }

    traduzirConstrutoLeia(leia: Leia): string {
        if (leia instanceof LeiaInteiro) return 'leia()';
        if (leia instanceof LeiaReal) return 'leia()';
        if (leia instanceof LeiaTexto) return 'leia()';
        if (leia instanceof LeiaInteiros) {
            const args = leia.argumentos?.length
                ? leia.argumentos.map((a) => this.dicionarioConstrutos.get(a.constructor)(a)).join(', ')
                : '';
            return args ? `leia(${args})` : 'leia()';
        }
        if (leia instanceof LeiaReais) {
            const args = leia.argumentos?.length
                ? leia.argumentos.map((a) => this.dicionarioConstrutos.get(a.constructor)(a)).join(', ')
                : '';
            return args ? `leia(${args})` : 'leia()';
        }
        if (leia instanceof LeiaTextos) {
            const args = leia.argumentos?.length
                ? leia.argumentos.map((a) => this.dicionarioConstrutos.get(a.constructor)(a)).join(', ')
                : '';
            return args ? `leia(${args})` : 'leia()';
        }
        return 'leia()';
    }

    traduzirConstrutoVetor(vetor: Vetor): string {
        if (!vetor.valores.length) return '[]';
        const valores = vetor.valores
            .map((v) => this.dicionarioConstrutos.get(v.constructor)(v))
            .join(', ');
        return `[${valores}]`;
    }

    // #endregion

    // #region Declarações

    protected logicaComumBlocoEscopo(declaracoes: Declaracao[]): string {
        let resultado = '{\n';
        this.indentacao += 4;

        if (typeof declaracoes[Symbol.iterator] === 'function') {
            for (const dec of declaracoes) {
                resultado += ' '.repeat(this.indentacao);
                const construtor = dec.constructor;
                if (this.dicionarioConstrutos.has(construtor)) {
                    resultado += this.dicionarioConstrutos.get(construtor)(dec);
                } else {
                    resultado += this.dicionarioDeclaracoes.get(construtor)(dec);
                }
                resultado += '\n';
            }
        }

        this.indentacao -= 4;
        resultado += ' '.repeat(this.indentacao) + '}';
        return resultado;
    }

    traduzirDeclaracaoBloco(bloco: Bloco): string {
        return this.logicaComumBlocoEscopo(bloco.declaracoes);
    }

    traduzirDeclaracaoConst(declaracaoConst: Const): string {
        const nome = declaracaoConst.simbolo.lexema;
        if (!declaracaoConst.inicializador) return `var ${nome}`;
        const valor = this.dicionarioConstrutos.get(declaracaoConst.inicializador.constructor)(
            declaracaoConst.inicializador
        );
        return `var ${nome} = ${valor}`;
    }

    traduzirDeclaracaoConstMultiplo(constMultiplo: ConstMultiplo): string {
        const nomes = constMultiplo.simbolos.map((s) => s.lexema).join(', ');
        const inicializador = this.dicionarioConstrutos.get(constMultiplo.inicializador.constructor)(
            constMultiplo.inicializador
        );
        return `var ${nomes} = ${inicializador}`;
    }

    traduzirDeclaracaoVar(declaracaoVar: Var): string {
        const nome = declaracaoVar.simbolo.lexema;
        if (!declaracaoVar.inicializador) return `var ${nome}`;
        const valor = this.dicionarioConstrutos.get(declaracaoVar.inicializador.constructor)(
            declaracaoVar.inicializador
        );
        return `var ${nome} = ${valor}`;
    }

    traduzirDeclaracaoReatribuicaoVariavel(reatribuicao: ReatribuicaoVariavel): string {
        const nome = reatribuicao.simbolo.lexema;
        const valor = this.dicionarioConstrutos.get(reatribuicao.inicializador.constructor)(
            reatribuicao.inicializador
        );
        return `${nome} = ${valor}`;
    }

    traduzirDeclaracaoEscreva(escreva: Escreva): string {
        const args = escreva.argumentos
            .map((a) => this.dicionarioConstrutos.get(a.constructor)(a))
            .join(', ');
        return `escreva(${args})`;
    }

    traduzirDeclaracaoEscrevaMesmaLinha(escreva: EscrevaMesmaLinha): string {
        const args = escreva.argumentos
            .map((a) => this.dicionarioConstrutos.get(a.constructor)(a))
            .join(', ');
        // `imprima` em Potigol não adiciona nova linha — mapeia para `escreva` com concatenação manual se necessário
        return `escreva(${args})`;
    }

    traduzirDeclaracaoExpressao(expressao: Expressao): string {
        return this.dicionarioConstrutos.get(expressao.expressao.constructor)(expressao.expressao);
    }

    traduzirDeclaracaoFuncao(declaracaoFuncao: FuncaoDeclaracao): string {
        const nome = declaracaoFuncao.simbolo.lexema;
        const params = declaracaoFuncao.funcao.parametros.map((p) => p.nome.lexema).join(', ');
        const corpo = this.logicaComumBlocoEscopo(declaracaoFuncao.funcao.corpo);
        return `função ${nome}(${params}) ${corpo}`;
    }

    traduzirDeclaracaoSe(declaracaoSe: Se): string {
        const condicao = this.dicionarioConstrutos.get(declaracaoSe.condicao.constructor)(
            declaracaoSe.condicao
        );
        let resultado = `se (${condicao}) `;
        resultado += this.dicionarioDeclaracoes.get(declaracaoSe.caminhoEntao.constructor)(
            declaracaoSe.caminhoEntao
        );

        if (declaracaoSe.caminhoSenao) {
            resultado += ' '.repeat(this.indentacao) + ' senão ';
            resultado += this.dicionarioDeclaracoes.get(declaracaoSe.caminhoSenao.constructor)(
                declaracaoSe.caminhoSenao
            );
        }
        return resultado;
    }

    traduzirDeclaracaoEnquanto(declaracaoEnquanto: Enquanto): string {
        const condicao = this.dicionarioConstrutos.get(declaracaoEnquanto.condicao.constructor)(
            declaracaoEnquanto.condicao
        );
        const corpo = this.dicionarioDeclaracoes.get(declaracaoEnquanto.corpo.constructor)(
            declaracaoEnquanto.corpo
        );
        return `enquanto (${condicao}) ${corpo}`;
    }

    traduzirDeclaracaoPara(para: Para): string {
        let resultado = 'para ';

        // inicializador pode ser Array ou Declaracao
        if (Array.isArray(para.inicializador)) {
            resultado +=
                this.dicionarioDeclaracoes.get(para.inicializador[0].constructor)(
                    para.inicializador[0],
                    false
                ) + '; ';
        } else {
            resultado +=
                this.dicionarioDeclaracoes.get(para.inicializador.constructor)(
                    para.inicializador,
                    false
                ) + '; ';
        }

        resultado +=
            this.dicionarioConstrutos.get(para.condicao.constructor)(para.condicao) + '; ';
        resultado +=
            this.dicionarioConstrutos.get(para.incrementar.constructor)(para.incrementar) + ' ';
        resultado += this.dicionarioDeclaracoes.get(para.corpo.constructor)(para.corpo);
        return resultado;
    }

    traduzirDeclaracaoParaGere(paraGere: ParaGere): string {
        // `para...gere` não tem equivalente direto em Delégua.
        // Traduz como um `para` numérico simples com retorna dentro do corpo.
        const nome = paraGere.simboloIteracao.lexema;
        const inicio = this.dicionarioConstrutos.get(paraGere.inicio.constructor)(paraGere.inicio);
        const fim = this.dicionarioConstrutos.get(paraGere.fim.constructor)(paraGere.fim);
        const passo = paraGere.passo
            ? this.dicionarioConstrutos.get(paraGere.passo.constructor)(paraGere.passo)
            : '1';

        const corpoParts = paraGere.corpo
            .map((dec: Declaracao) => {
                const construtor = dec.constructor;
                if (this.dicionarioConstrutos.has(construtor)) {
                    return ' '.repeat(this.indentacao + 4) + this.dicionarioConstrutos.get(construtor)(dec);
                }
                return ' '.repeat(this.indentacao + 4) + this.dicionarioDeclaracoes.get(construtor)(dec);
            })
            .join('\n');

        return (
            `para (var ${nome} = ${inicio}; ${nome} <= ${fim}; ${nome} = ${nome} + ${passo}) {\n` +
            corpoParts +
            '\n' +
            ' '.repeat(this.indentacao) +
            '}'
        );
    }

    traduzirDeclaracaoParaEmGere(paraEmGere: ParaEmGere): string {
        const nome = paraEmGere.simboloIteracao.lexema;
        const colecao = this.dicionarioConstrutos.get(paraEmGere.colecao.constructor)(paraEmGere.colecao);

        const corpoParts = paraEmGere.corpo
            .map((dec: Declaracao) => {
                const construtor = dec.constructor;
                if (this.dicionarioConstrutos.has(construtor)) {
                    return ' '.repeat(this.indentacao + 4) + this.dicionarioConstrutos.get(construtor)(dec);
                }
                return ' '.repeat(this.indentacao + 4) + this.dicionarioDeclaracoes.get(construtor)(dec);
            })
            .join('\n');

        const guarda = paraEmGere.condicao
            ? ` se (${this.dicionarioConstrutos.get(paraEmGere.condicao.constructor)(paraEmGere.condicao)})`
            : '';

        return (
            `para cada ${nome} em ${colecao}${guarda} {\n` +
            corpoParts +
            '\n' +
            ' '.repeat(this.indentacao) +
            '}'
        );
    }

    traduzirDeclaracaoParaCada(paraCada: ParaCada): string {
        const variavel = this.dicionarioConstrutos.get(paraCada.variavelIteracao.constructor)(
            paraCada.variavelIteracao
        );
        const colecao = this.dicionarioConstrutos.get(paraCada.vetorOuDicionario.constructor)(
            paraCada.vetorOuDicionario
        );
        const corpo = this.dicionarioDeclaracoes.get(paraCada.corpo.constructor)(paraCada.corpo);
        return `para cada ${variavel} em ${colecao} ${corpo}`;
    }

    traduzirDeclaracaoEscolha(escolha: Escolha): string {
        const condicao = this.dicionarioConstrutos.get(escolha.identificadorOuLiteral.constructor)(
            escolha.identificadorOuLiteral
        );
        let resultado = `escolha (${condicao}) {\n`;
        this.indentacao += 4;

        for (const caminho of escolha.caminhos) {
            for (const cond of caminho.condicoes) {
                const condStr = this.dicionarioConstrutos.get(cond.constructor)(cond);
                resultado += ' '.repeat(this.indentacao) + `caso ${condStr}:\n`;
            }
            this.indentacao += 4;
            for (const dec of caminho.declaracoes) {
                const construtor = dec.constructor;
                const linha =
                    this.dicionarioDeclaracoes.has(construtor)
                        ? this.dicionarioDeclaracoes.get(construtor)(dec)
                        : this.dicionarioConstrutos.get(construtor)(dec);
                resultado += ' '.repeat(this.indentacao) + linha + '\n';
            }
            this.indentacao -= 4;
        }

        if (escolha.caminhoPadrao) {
            resultado += ' '.repeat(this.indentacao) + 'padrao:\n';
            this.indentacao += 4;
            for (const dec of escolha.caminhoPadrao.declaracoes) {
                const construtor = dec.constructor;
                const linha =
                    this.dicionarioDeclaracoes.has(construtor)
                        ? this.dicionarioDeclaracoes.get(construtor)(dec)
                        : this.dicionarioConstrutos.get(construtor)(dec);
                resultado += ' '.repeat(this.indentacao) + linha + '\n';
            }
            this.indentacao -= 4;
        }

        this.indentacao -= 4;
        resultado += ' '.repeat(this.indentacao) + '}';
        return resultado;
    }

    traduzirDeclaracaoRetorna(retorna: Retorna): string {
        if (!retorna.valor) return 'retorna';
        const valor = this.dicionarioConstrutos.get(retorna.valor.constructor)(retorna.valor);
        return `retorna ${valor}`;
    }

    traduzirDeclaracaoClasse(classe: Classe): string {
        let resultado = `classe ${classe.simbolo.lexema}`;
        if (classe.superClasse) {
            resultado += ` herda ${(classe.superClasse as any).simbolo.lexema}`;
        }
        resultado += ' {\n';
        this.indentacao += 4;

        for (const prop of classe.propriedades as PropriedadeClasse[]) {
            resultado += ' '.repeat(this.indentacao) + `var ${prop.nome.lexema}\n`;
        }
        for (const metodo of classe.metodos) {
            resultado += ' '.repeat(this.indentacao) + this.traduzirDeclaracaoFuncao(metodo) + '\n';
        }

        this.indentacao -= 4;
        resultado += ' '.repeat(this.indentacao) + '}';
        return resultado;
    }

    traduzirDeclaracaoAliasTipo(alias: AliasTipo): string {
        // Potigol: `tipo NovaNome = TipoOriginal`
        // Delégua não tem alias de tipo, então ignoramos ou emitimos um comentário.
        return `// tipo ${alias.simbolo.lexema} = ${alias.tipoOriginal}`;
    }

    // #endregion

    dicionarioConstrutos = new Map<unknown, (...argumentos: any[]) => any>([
        [AcessoIndiceVariavel, this.traduzirConstrutoAcessoIndiceVariavel.bind(this)],
        [AcessoMetodoOuPropriedade, this.traduzirConstrutoAcessoMetodoOuPropriedade.bind(this)],
        [Agrupamento, this.traduzirConstrutoAgrupamento.bind(this)],
        [Atribuir, this.traduzirConstrutoAtribuir.bind(this)],
        [Binario, this.traduzirConstrutoBinario.bind(this)],
        [Chamada, this.traduzirConstrutoChamada.bind(this)],
        [Constante, this.traduzirConstrutoConstante.bind(this)],
        [DefinirValor, this.traduzirConstrutoDefinirValor.bind(this)],
        [FimPara, this.traduzirConstrutoFimPara.bind(this)],
        [FuncaoConstruto, this.traduzirFuncaoConstruto.bind(this)],
        [Isto, () => 'isto'],
        [LeiaInteiro, this.traduzirConstrutoLeia.bind(this)],
        [LeiaInteiros, this.traduzirConstrutoLeia.bind(this)],
        [LeiaReal, this.traduzirConstrutoLeia.bind(this)],
        [LeiaReais, this.traduzirConstrutoLeia.bind(this)],
        [LeiaTexto, this.traduzirConstrutoLeia.bind(this)],
        [LeiaTextos, this.traduzirConstrutoLeia.bind(this)],
        [Leia, this.traduzirConstrutoLeia.bind(this)],
        [Literal, this.traduzirConstrutoLiteral.bind(this)],
        [Logico, this.traduzirConstrutoLogico.bind(this)],
        [Unario, this.traduzirConstrutoUnario.bind(this)],
        [Variavel, this.traduzirConstrutoVariavel.bind(this)],
        [Vetor, this.traduzirConstrutoVetor.bind(this)],
    ]);

    dicionarioDeclaracoes = new Map<unknown, (...argumentos: any[]) => any>([
        [AliasTipo, this.traduzirDeclaracaoAliasTipo.bind(this)],
        [Bloco, this.traduzirDeclaracaoBloco.bind(this)],
        [Classe, this.traduzirDeclaracaoClasse.bind(this)],
        [Const, this.traduzirDeclaracaoConst.bind(this)],
        [ConstMultiplo, this.traduzirDeclaracaoConstMultiplo.bind(this)],
        [Continua, () => 'continua'],
        [Enquanto, this.traduzirDeclaracaoEnquanto.bind(this)],
        [Escolha, this.traduzirDeclaracaoEscolha.bind(this)],
        [Escreva, this.traduzirDeclaracaoEscreva.bind(this)],
        [EscrevaMesmaLinha, this.traduzirDeclaracaoEscrevaMesmaLinha.bind(this)],
        [Expressao, this.traduzirDeclaracaoExpressao.bind(this)],
        [FuncaoDeclaracao, this.traduzirDeclaracaoFuncao.bind(this)],
        [Para, this.traduzirDeclaracaoPara.bind(this)],
        [ParaCada, this.traduzirDeclaracaoParaCada.bind(this)],
        [ParaEmGere, this.traduzirDeclaracaoParaEmGere.bind(this)],
        [ParaGere, this.traduzirDeclaracaoParaGere.bind(this)],
        [ReatribuicaoVariavel, this.traduzirDeclaracaoReatribuicaoVariavel.bind(this)],
        [Retorna, this.traduzirDeclaracaoRetorna.bind(this)],
        [Se, this.traduzirDeclaracaoSe.bind(this)],
        [Sustar, () => 'sustar'],
        [Var, this.traduzirDeclaracaoVar.bind(this)],
    ]);

    traduzir(declaracoes: Declaracao[]): string {
        let resultado = '';
        for (const declaracao of declaracoes) {
            const construtor = declaracao.constructor;
            if (this.dicionarioDeclaracoes.has(construtor)) {
                resultado += this.dicionarioDeclaracoes.get(construtor)(declaracao) + '\n';
            } else if (this.dicionarioConstrutos.has(construtor)) {
                resultado += this.dicionarioConstrutos.get(construtor)(declaracao) + '\n';
            }
        }
        return resultado;
    }
}
