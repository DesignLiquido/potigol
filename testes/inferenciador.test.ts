import { inferirTipoVariavel } from '../fontes/interpretador/inferenciador';
import { EstruturaCubo, EstruturaMatriz, EstruturaTupla } from '../fontes/interpretador/estruturas';

/** Simula um empacotador que renomeia uma classe (por exemplo, `EstruturaMatriz2`). */
function comNomeTrocado<T>(classe: Function, acao: () => T): T {
    const original = Object.getOwnPropertyDescriptor(classe, 'name') as PropertyDescriptor;
    Object.defineProperty(classe, 'name', { value: `${classe.name}2`, configurable: true });
    try {
        return acao();
    } finally {
        Object.defineProperty(classe, 'name', original);
    }
}

describe('inferirTipoVariavel', () => {
    it('reconhece estruturas de Potigol pela classe', () => {
        expect(inferirTipoVariavel(new EstruturaMatriz([[1]]) as any)).toBe('Matriz');
        expect(inferirTipoVariavel(new EstruturaCubo([[[1]]]) as any)).toBe('Cubo');
        expect(inferirTipoVariavel(new EstruturaTupla([1, 2]) as any)).toBe('Tupla');
    });

    it('continua reconhecendo estruturas quando a classe é renomeada por empacotadores', () => {
        const tipo = comNomeTrocado(EstruturaMatriz, () => inferirTipoVariavel(new EstruturaMatriz([[1]]) as any));

        expect(tipo).toBe('Matriz');
    });

    it('não confunde objetos que apenas imitam o nome da classe', () => {
        const imitacao = { constructor: { name: 'EstruturaMatriz' } };

        expect(inferirTipoVariavel(imitacao as any)).toBe('Dicionário');
    });
});
