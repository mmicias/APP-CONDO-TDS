ALTER TABLE "ZeladoriaChecklistItem"
  ADD COLUMN "anexosAntes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "anexosDepois" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
