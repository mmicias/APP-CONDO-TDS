DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = 'Area'
    ) THEN
        WITH legacy_area_base AS (
            SELECT
                area."id",
                area."tenantId",
                area."nome",
                area."descricao",
                area."createdAt",
                area."updatedAt",
                trim(both '-' from regexp_replace(
                    lower(
                        translate(
                            area."nome",
                            'ÁÀÃÂÄáàãâäÉÈÊËéèêëÍÌÎÏíìîïÓÒÕÔÖóòõôöÚÙÛÜúùûüÇçÑñ',
                            'AAAAAaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn'
                        )
                    ),
                    '[^a-z0-9]+',
                    '-',
                    'g'
                )) AS base_slug
            FROM "Area" area
        ),
        prepared_areas AS (
            SELECT
                legacy."id",
                legacy."tenantId",
                legacy."nome",
                legacy."descricao",
                COALESCE(
                    NULLIF(legacy.base_slug, ''),
                    CONCAT('area-', substring(legacy."id" FROM 1 FOR 8))
                ) AS raw_slug,
                legacy."createdAt",
                legacy."updatedAt"
            FROM legacy_area_base legacy
        ),
        final_areas AS (
            SELECT
                prepared."id",
                prepared."tenantId",
                prepared."nome",
                prepared."descricao",
                CASE
                    WHEN EXISTS (
                        SELECT 1
                        FROM "AreaComumLazer" current_area
                        WHERE current_area."tenantId" = prepared."tenantId"
                          AND current_area."slug" = prepared.raw_slug
                          AND current_area."id" <> prepared."id"
                    )
                    THEN CONCAT(prepared.raw_slug, '-', substring(md5(prepared."id") FROM 1 FOR 6))
                    ELSE prepared.raw_slug
                END AS final_slug,
                prepared."createdAt",
                prepared."updatedAt"
            FROM prepared_areas prepared
        )
        INSERT INTO "AreaComumLazer" (
            "id",
            "tenantId",
            "slug",
            "nome",
            "descricao",
            "ativo",
            "ordemExibicao",
            "createdAt",
            "updatedAt"
        )
        SELECT
            final_area."id",
            final_area."tenantId",
            final_area.final_slug,
            final_area."nome",
            final_area."descricao",
            true,
            100,
            final_area."createdAt",
            final_area."updatedAt"
        FROM final_areas final_area
        WHERE NOT EXISTS (
            SELECT 1
            FROM "AreaComumLazer" current_area
            WHERE current_area."id" = final_area."id"
               OR (
                    current_area."tenantId" = final_area."tenantId"
                AND current_area."nome" = final_area."nome"
               )
        );
    END IF;
END $$;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = 'Transparencia'
    ) THEN
        INSERT INTO "Comunicado" (
            "id",
            "tenantId",
            "titulo",
            "conteudo",
            "tipo",
            "prioridade",
            "status",
            "sourceModule",
            "sourceRefId",
            "createdAt"
        )
        SELECT
            legacy."id",
            legacy."tenantId",
            legacy."titulo",
            CONCAT(
                'Publicacao oficial de transparencia do condominio.',
                E'\nCategoria: ',
                COALESCE(NULLIF(legacy."categoria", ''), 'GERAL'),
                CASE
                    WHEN legacy."descricao" IS NOT NULL AND btrim(legacy."descricao") <> ''
                    THEN CONCAT(E'\nDescricao: ', legacy."descricao")
                    ELSE ''
                END,
                CASE
                    WHEN legacy."referencia" IS NOT NULL AND btrim(legacy."referencia") <> ''
                    THEN CONCAT(E'\nReferencia: ', legacy."referencia")
                    ELSE ''
                END
            ),
            'INFORMATIVO'::"TipoComunicado",
            'NORMAL',
            'ATIVO'::"StatusComunicado",
            'TRANSPARENCIA_ALIAS',
            CONCAT('legacy:', legacy."id"),
            legacy."createdAt"
        FROM "Transparencia" legacy
        WHERE NOT EXISTS (
            SELECT 1
            FROM "Comunicado" comunicado
            WHERE comunicado."sourceModule" = 'TRANSPARENCIA_ALIAS'
              AND comunicado."sourceRefId" = CONCAT('legacy:', legacy."id")
        );
    END IF;
END $$;

DROP TABLE IF EXISTS "Transparencia";
DROP TABLE IF EXISTS "Area";
