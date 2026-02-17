import { ComunicadosService } from './comunicado.service';
import { CreateComunicadoDto } from './dto/create-comunicado.dto';
export declare class ComunicadosController {
    private readonly comunicadosService;
    constructor(comunicadosService: ComunicadosService);
    findAll(): Promise<{
        id: string;
        createdAt: Date;
        titulo: string;
        conteudo: string;
        tipo: import(".prisma/client").$Enums.TipoComunicado;
        prioridade: string | null;
    }[]>;
    create(createComunicadoDto: CreateComunicadoDto): Promise<{
        id: string;
        createdAt: Date;
        titulo: string;
        conteudo: string;
        tipo: import(".prisma/client").$Enums.TipoComunicado;
        prioridade: string | null;
    }>;
    update(id: string, updateData: any): Promise<{
        id: string;
        createdAt: Date;
        titulo: string;
        conteudo: string;
        tipo: import(".prisma/client").$Enums.TipoComunicado;
        prioridade: string | null;
    }>;
    remove(id: string): Promise<{
        id: string;
        createdAt: Date;
        titulo: string;
        conteudo: string;
        tipo: import(".prisma/client").$Enums.TipoComunicado;
        prioridade: string | null;
    }>;
}
