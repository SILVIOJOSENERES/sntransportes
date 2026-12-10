-- Execute uma única vez no banco MySQL legado antes de iniciar a API atualizada.
ALTER TABLE ALUNO ADD COLUMN DATACADASTRO DATE NULL;