# 🚗 Carro Cardápio — Template Base para Vitrine de Veículos

Versão ultraleve com a **mesma base dos cardápios online** (Vite + HTML/CSS/JS puro, sem servidor Node/Render):
- **3 slides** rotativos no topo (versões desktop e mobile)
- **5 cliques na logo** do cabeçalho para abrir o Painel Admin (`admin.html`)
- **No máximo 5 fotos por veículo**, com galeria interativa no modal e simulador de financiamento
- **Lista de Interesse** integrada ao **WhatsApp**
- Publicação gratuita em **1 único lugar** (**Vercel** ou **GitHub Pages**), funcionando 100% estático (`public/data/vehicles.json`) ou conectado opcionalmente direto na **Supabase** (sem Render)

---

## Como clonar para criar o site de um novo cliente

1. **Duplique a pasta `Carro Cardapio`** e renomeie para o nome da loja cliente (ex.: `MotorsFormosa`).
   - Se a cópia tiver `.git/`, apague a pasta `.git/` da cópia antes de criar o repositório do cliente.
2. Personalize os dados principais em **`public/data/vehicles.json`**:
   - `config.storeSlug`: identificador único sem espaços (ex.: `"motors_formosa"`).
   - `config.storeName`, `storeTagline`, `address`, `hours`, `whatsapp`, `whatsappDisplay`, `instagram`, `primaryColor`.
   - `heroSlides`: exatamente os **3 slides** do topo (`banner-01` a `banner-03`, web e mobile).
   - `categories` e `vehicles` (cada veículo com até **5 fotos** em `images`).
3. Coloque a logo e as imagens em **`public/images/`**.
4. Para testar localmente:
   ```powershell
   npm install
   npm run dev
   ```
5. Para acessar o Painel Admin:
   - Clique **5 vezes rápidas na logo** no topo do site (ou abra `/admin.html`).

---

## Como publicar na Vercel (Custo R$ 0)

1. Suba a pasta do cliente para um repositório novo no GitHub:
   ```powershell
   git init
   git add .
   git commit -m "Versao inicial da loja"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/NOME_DO_REPO.git
   git config http.sslbackend openssl
   git push -u origin main
   ```
2. Na **Vercel**: **Add New → Project** → importe o repositório → deixe **Framework Preset: Vite**, **Build Command: `npm run build`**, **Output Directory: `dist`** e clique em **Deploy**.

### Como converter fotos do cliente para `.webp` automaticamente
1. Jogue as fotos `.jpg` / `.png` recebidas do cliente na pasta **`fotos-novas/`** (ex.: `civic-2022-1.jpg`, `civic-2022-2.jpg`).
2. Rode no terminal:
   ```powershell
   npm run convert-images
   ```
   *(ou `npm run convert-images -- --clean` para limpar a pasta `fotos-novas/` após converter)*.
3. As imagens já saem otimizadas em **`.webp`** dentro de **`public/images/`** (largura máxima 1200px, orientação de celular corrigida e nomes sem acento/espaço) e o terminal imprime os caminhos prontos para colar em `public/data/vehicles.json`.

### Como atualizar os carros depois de publicado
- **Modo 100% grátis sem banco (estático):** abra o painel (5 cliques na logo), cadastre/edite os carros (até 5 fotos cada), clique em **Exportar `vehicles.json`**, substitua `public/data/vehicles.json` no projeto e dê `git push`.
- **Modo Online pelo celular (opcional com Supabase):** crie um projeto na Supabase, rode `supabase_schema.sql` no SQL Editor, coloque `supabaseUrl` e `supabaseAnonKey` em `public/data/vehicles.json` (ou nas **Chaves Supabase** dentro do `admin.html`) e o lojista pode cadastrar carros e fotos direto pelo celular sem precisar de Render.
