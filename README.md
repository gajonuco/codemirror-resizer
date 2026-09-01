# CodeMirror Resizer

Extensão para navegadores Chromium (Chrome, Brave, Edge) que combina duas funcionalidades essenciais:

1. **CodeMirror Resizer:** Permite redimensionar editores CodeMirror com o mouse e personalizar o tamanho da fonte.
2. **Mapeador de Respostas:** Copia e preenche em lote os campos de **Respostas mapeadas** na ferramenta HTTP Request utilizando JSON.

---

## 🚀 Recursos

### 📐 CodeMirror Resizer
- 🔍 Alça de redimensionamento no canto inferior direito dos editores CodeMirror.
- 🔤 Ajuste dinâmico de tamanho de fonte (`px`) com salvamento no `chrome.storage`.
- ⚡ Ativação/Desativação global com 1 clique no popup.

### 📋 Mapeador de Respostas
- 📋 **Copiar JSON:** Copia todas as respostas mapeadas da tela em formato JSON estruturado (`"Salvar como": "Origem"`).
- 📥 **Colar JSON:** Preenche dezenas de campos automaticamente simulando a digitação nativa do React.
- 🎯 **Injeção de Botões na Tela:** Adiciona os botões de ação diretamente acima do bloco de *Respostas mapeadas*.

---

## ⚙️ Como Instalar no Chrome / Brave / Edge

1. Acesse a página de extensões do navegador (`chrome://extensions`).
2. Ative o **Modo do desenvolvedor** no canto superior direito.
3. Clique em **Carregar sem compactação** (*Load unpacked*).
4. Selecione a pasta do repositório:
   ` /home/ixcsoft/Documentos/extensão mapping/codemirror-resizer `
5. Pronto! A extensão estará pronta para uso.

---

## 📄 Exemplo de JSON para Mapeamento

```json
{
  "idDaOS": "registros[0].id",
  "data_agenda": "registros[0].data_agenda",
  "id_tecnico": "registros[0].id_tecnico"
}
```
