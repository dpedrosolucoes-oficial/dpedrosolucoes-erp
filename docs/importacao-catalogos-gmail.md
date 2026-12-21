# Importação de catálogos recebidos por Gmail

Atualizado em 21/12/2026.

## Lote estruturado no ficheiro JSON

O ficheiro `data/importacao-produtos-gmail.json` contém 60 registos estruturados:
- 12 produtos SOGEPLAST (catálogo com IVA incluído).
- 12 produtos ACAIL (tabela de preços sem IVA).
- 23 modelos SERE Furniture com preço de exportação em USD e 1 referência de módulos de roupeiro sem preço agregado.
- 12 referências de porcelanato Silverado em USD/m².

## Estado da base de dados

Os produtos SOGEPLAST e ACAIL foram gravados anteriormente. O lote SERE e Silverado foi também gravado/atualizado na tabela `products`, usando a chave da empresa e SKU. A consulta de verificação encontrou:
- SERE: 32 registos correspondentes no ERP (inclui referências que já existiam antes do lote atual).
- Silverado: 24 registos correspondentes no ERP (inclui referências que já existiam antes do lote atual).
- Todos os 36 registos do lote atual estão inativos; não aparecem como produtos publicáveis até validação.

## Condições comerciais e limitações

- SOGEPLAST: preços em AOA com IVA incluído; acréscimo comercial de 25%.
- ACAIL: preços em AOA sem IVA; acréscimo de 25% calculado antes do IVA.
- SERE: preços de exportação em USD. O PDF não especifica Incoterm, transporte ou validade; confirmar com fornecedor.
- Silverado: cotação FOB Mundra em USD/m², MOQ de 1 contentor FCL de 28MT, validade indicada de 10 dias desde 14/12/2026 (até 24/12/2026). Na data desta revisão (21/12/2026), o prazo indicado ainda não terminou; reconfirmar a cotação antes de qualquer encomenda.
- Não foram incluídos frete, seguro, direitos aduaneiros, instalação ou outros custos logísticos.
- Os produtos continuam inativos por segurança comercial e não foram publicados no website.

## Catálogos restantes para extração e validação

XCH (câmaras solares), SUMRING (alarme/deteção de incêndio), Pattern New Energy (baterias/energia solar), Pratley (material elétrico), CAPLOONBA (quartos infantis e juvenis) e STYLUS (documento de abertura de cliente, não um catálogo de produtos).
A extração desses PDFs requer validação adicional de modelos, códigos, preços e/ou imagens. Nenhum preço será inventado.

## Execução do importador

Pré-visualização:

```bash
node scripts/importar-produtos-gmail.mjs --dry-run
```

Importação real, apenas em ambiente seguro com credenciais:

```bash
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... COMPANY_ID=... node scripts/importar-produtos-gmail.mjs
```

O importador usa a tabela real `products`, associa os registos por `company_id + sku` e mantém os produtos inativos por padrão.
