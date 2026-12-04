# consumo

Mod do Claude Code que mostra, numa faixa acima do campo de mensagem e na linha de status, quanto do limite de uso da assinatura já foi gasto na janela de 5 horas e na janela semanal, com barra colorida (verde, amarelo a partir de 70%, vermelho a partir de 90%) e o tempo que falta para cada janela renovar. Avisa com um toast quando uma janela passa de 90%. O comando `/consumo` mostra os mesmos números em texto e reexibe a faixa se ela foi ocultada.

Os números vêm das próprias respostas da API (os mesmos que o Claude Code usa nos avisos de limite), então só aparecem depois da primeira resposta da sessão e só em plano de assinatura.

## Instalar

Numa sessão do Claude Code, digite:

```
/plugin install consumo --marketplace ChristianFelipe13/claude-mod-consumo
```

Responda `y` para adicionar o marketplace e escolha o escopo "user" para valer em todas as sessões.
