-- Execute uma única vez no banco MySQL legado antes de usar múltiplos e-mails no cadastro.
ALTER TABLE ALUNO MODIFY COLUMN EMAIL VARCHAR(255) NULL;
