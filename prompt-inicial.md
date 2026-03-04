Tenho uma ideia geral de projeto e gostaria da sua ajuda para planejar e desenvolver.
Uma aplicacao de metricas para o trabalho, a fim de gerar relatorios para gestao e acompanhamento pessoal.

O usuario pode usar uma CLI estilizada como OpenCode, ClaudeCode, etc...
Ou adicionar diretamente nos arquivos na pasta destino.

Deve ser possivel o usuario utilizar diferentes modelos de IA.
(Exemplo: se o usuario nao tiver assinatura de nenhuma, utilizar uma FREE, ou ele pode adicionar suas proprias API Keys, assim como no OpenCode)

CLI + Arquivos .md

Pastas e Arquivos:
- dailys/
    janeiro.md -> Anotacoes de janeiro
    fevereiro.md -> Anotacoes de fevereiro..
- tasks/
    janeiro/ -> Tasks realizadas em janeiro
      001.md -> Historia de Usuario da Task 001 em markdown
      002.pdf -> Historia de Usuario da Task 002 em PDF
- bugs/
    projeto1.md -> Bugs corrigidos no projeto1
    projeto2.md -> Bugs corrigidos no projeto2

Comandos CLI:
 - /dailyadd XXXXX - Adiciona XXXXX (descricao) ao "daily" atual
 - /daily - Mostra as anotacoes de daily atual
 - /taskadd XXXXX - Adiciona task XXXXX a tasks feitas
 - /tasks - Mostra tasks ja realizadas
 - /bugadd - Adiciona bug a bugs resolvidos
 - /bugs - Mostra bugs ja resolvidos
 - /summary - Resume tudo feito
 - /summaryby - "week" / "month" / "year" - Escolhe fazer o resumo por semana, mes ou ano

Cuidados:
- E possivel que o usuario coloque "Realizei task 123" na daily e adicione a mesma task na pasta de tasks feitas. Essa atividade deve ser contabilizada apenas uma vez
- E possivel que o usuario coloque "Corrigi Bug X" na daily e adicione o mesmo bug na pasta de bugs corrigidos. Essa atividade deve ser contabilizada apenas uma vez


Exemplos de arquivos:


projeto/dailys/marco.md

```
```
# Daily Marco

## 04/03/26
- Hosts config // esteira2
- videos/reunioes Tema Penhora, Processos de trabalho e IA
- Acessos Azure, JIRA e Wiki Telefonica
- Passagem de conhecimento MFE
- Acessos e clones dos repositorios FE

-> falta acesso copilot


---- 

## 03/03/26
- Onboarding com RH e Gestao
- Acesso VPN 
- Assisti videos/reunioes de passagem conhecimento Vivo sobre P1 -> P3
- Os proximos sao alinhamentos sobre o Tema Penhora, Processos de trabalho
e alinhamentos de IA
- Mais tarde passagem de conhecimento sobre os MFE
```
```
```
```



Me ajude a revisar estrutura de pastas, arquivos, o que posso ou nao fazer, pontos de atencao e melhoria, antes de pensarmos em codigo propriamente dito
