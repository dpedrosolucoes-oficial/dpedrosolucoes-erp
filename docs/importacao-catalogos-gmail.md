# Importação de catálogos recebidos por Gmail

Atualizado em 21/12/2026.

## Lote inicial preparado

O ficheiro `data/importacao-produtos-gmail.json` contém 24 registos iniciais extraídos de PDFs recebidos no Gmail:

- 12 produtos SOGEPLAST, do ficheiro `CATALOGUE 01-10-2026.pdf`. Os preços de origem estão em AOA e incluem IVA.
- 12 produtos ACAIL, da `Tabela de Preços 2026.pdf`. Os preços de origem estão em AOA e são sem IVA.

O ERP já tem fornecedores SOGEPLAST e ACAIL associados. Os registos deste lote foram gravados na tabela `products` para a empresa D.PEDRO SOLUÇÕES, com acréscimo de 25%.

## Segurança comercial

Todos os produtos deste lote foram gravados com `is_active=false` e `is_featured=false`. Assim, não ficam publicados automaticamente no catálogo público antes da confirmação de preços, stock, condições fiscais e disponibilidade.

- SOGEPLAST: o preço recebido inclui IVA; o acréscimo de 25% foi aplicado sobre esse preço.
- ACAIL: o preço recebido não inclui IVA; o acréscimo de 25% foi aplicado sobre o preço sem IVA. O IVA deverá ser calculado separadamente conforme a regra fiscal aplicável.
- Não foram incluídos transporte, seguro, direitos aduaneiros, instalação ou outros custos logísticos.
- Os PDFs de XCH, Silverado, SUMRING, CAPLOONBA, SERE Furniture, Pattern Battery, Pratley e STYLUS também foram localizados. Alguns contêm apenas imagens, exigem OCR/revisão ou não têm preços exportáveis suficientes. Não foram transformados automaticamente em produtos com preços inventados.

## Execução do importador

Pré-visualização:

```bash
node scripts/importar-produtos-gmail.mjs --dry-run
```

Importação real (apenas em ambiente seguro com credenciais):

```bash
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... COMPANY_ID=... node scripts/importar-produtos-gmail.mjs
```

O importador usa a tabela real `products`, associa os registos por `company_id + sku`, actualiza SKU já existente e mantém os produtos inativos por padrão.
