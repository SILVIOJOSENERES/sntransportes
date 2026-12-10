-- Execute uma única vez no banco existente antes de iniciar a API atualizada.
ALTER TABLE VIAGEM
  ADD COLUMN KMINICIAL INT NULL,
  ADD COLUMN KMFINAL INT NULL,
  ADD COLUMN KMTOTAL INT NULL;
