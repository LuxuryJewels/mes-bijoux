const DB_URL = "https://api.npoint.io/cf3d35db49c566bec370";

document.addEventListener("DOMContentLoaded", () => {
    if(localStorage.getItem("isAdmin") !== "true"){
        window.location.href = "admin-login.html";
        return;
    }
    renderAdminTable();
});

// --- AFFICHAGE ---
async function renderAdminTable() {
    const tbody = document.getElementById('admin-body');
    if (!tbody) return;

    try {
        const response = await fetch(`${DB_URL}?t=${Date.now()}`);
        const products = await response.json();

        tbody.innerHTML = ""; 
        products.forEach((p) => {
            tbody.innerHTML += `
                <tr>
                    <td>${p.id}</td>
                    <td>${p.name}</td>
                    <td>${p.category}</td>
                    <td>${p.price.toLocaleString()} FCFA</td>
                    <td><img src="img/${p.image}" style="width:50px; border-radius: 6px;"></td>
                    <td>
                        <button class="btn-modify" onclick="prepareEdit(${p.id})">✎ Modifier</button>
                        <button class="btn-delete" onclick="deleteProduct(${p.id})">✕</button>
                    </td>
                </tr>
            `;
        });
    } catch (error) {
        console.error("Erreur:", error);
    }
}

// --- PRÉPARER LA MODIFICATION ---
async function prepareEdit(id) {
    try {
        const response = await fetch(DB_URL);
        const products = await response.json();
        const product = products.find(p => p.id == id);

        if (product) {
            // Remplir les champs du formulaire
            document.getElementById("p-id").value = product.id;
            document.getElementById("p-name").value = product.name;
            document.getElementById("p-category").value = product.category;
            document.getElementById("p-price").value = product.price;
            document.getElementById("p-image").value = product.image;

            // Changer l'interface du formulaire
            document.getElementById("form-title").innerText = "Modifier le produit";
            document.getElementById("btn-submit").innerText = "Mettre à jour";
            document.getElementById("btn-cancel").style.display = "inline-block";
            
            // Scroller vers le formulaire
            document.querySelector(".form-container").scrollIntoView({ behavior: 'smooth' });
        }
    } catch (e) {
        alert("Erreur lors de la récupération du produit");
    }
}

// --- SAUVEGARDER (AJOUT OU MODIF) ---
async function saveProduct() {
    const id = document.getElementById("p-id").value;
    const name = document.getElementById("p-name").value.trim();
    const price = parseInt(document.getElementById("p-price").value);
    const category = document.getElementById("p-category").value;
    const image = document.getElementById("p-image").value.trim();

    if(!name || isNaN(price) || !image) return alert("Champs invalides");

    try {
        const response = await fetch(`${DB_URL}?t=${Date.now()}`);
        let products = await response.json();

        if (id) {
            // MODE MODIFICATION : On préserve la date de création existante
            const index = products.findIndex(p => p.id == id);
            if (index !== -1) {
                // On utilise le spread operator (...) pour garder les champs non modifiés (comme dateAdded)
                products[index] = { ...products[index], name, price, category, image };
            }
        } else {
            // MODE AJOUT : On ajoute la date de création (timestamp)
            products.push({ 
                id: Date.now(), 
                name, 
                price, 
                category, 
                image,
                dateAdded: Date.now() // <--- NOUVEAU : Enregistre l'heure précise
            });
        }

        // ... reste du code (fetch POST)

        // Envoi vers npoint.io
        const saveRes = await fetch(DB_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(products)
        });

        if (saveRes.ok) {
            alert(id ? "Produit mis à jour !" : "Produit ajouté !");
            resetForm();
            renderAdminTable();
        }
    } catch (e) {
        alert("Erreur de connexion : " + e.message);
    }
}

// --- RÉINITIALISER LE FORMULAIRE ---
function resetForm() {
    document.getElementById("p-id").value = "";
    document.getElementById("p-name").value = "";
    document.getElementById("p-price").value = "";
    document.getElementById("p-image").value = "";
    document.getElementById("form-title").innerText = "Ajouter un produit";
    document.getElementById("btn-submit").innerText = "Ajouter";
    document.getElementById("btn-cancel").style.display = "none";
}

// --- SUPPRIMER ---
async function deleteProduct(id) {
    if(!confirm("Supprimer ce produit ?")) return;
    try {
        const response = await fetch(`${DB_URL}?t=${Date.now()}`);
        let products = await response.json();
        const newList = products.filter(p => p.id != id);

        await fetch(DB_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newList)
        });
        renderAdminTable();
    } catch (error) {
        alert("Erreur suppression");
    }
}
// --- GESTION DES COMMANDES (CLOCHE) ---
let orders = [];
const ORDERS_DB_URL = "https://api.npoint.io/1116d5b6accaee02a3cc"; 

async function loadOrders() {
    try {
        // Le ?t=Date.now() force le navigateur à ne pas utiliser le cache (important !)
        const response = await fetch(`${ORDERS_DB_URL}?t=${Date.now()}`);
        const data = await response.json();
        
        // On s'assure que data est bien un tableau
        orders = Array.isArray(data) ? data : [];
        
        console.log("Commandes chargées :", orders.length); // Pour vérifier dans la console
        updateOrderBadge();
    } catch (e) {
        console.error("Erreur chargement commandes", e);
    }
}

function updateOrderBadge() {
    const badge = document.getElementById('order-count');
    if (!badge) {
        console.error("L'élément 'order-count' n'existe pas dans le HTML");
        return;
    }
    
    // On compte les commandes où read est strictement égal à false
    const unread = orders.filter(o => o.read === false).length;
    
    if (unread > 0) {
        badge.innerText = unread;
        badge.style.display = "block"; // On l'affiche s'il y a des messages
    } else {
        badge.style.display = "none";  // On le cache s'il n'y a rien
    }
}

// Relancer le chargement toutes les 30 secondes pour voir les nouvelles commandes sans rafraîchir
setInterval(loadOrders, 30000);

// Charger au démarrage
document.addEventListener('DOMContentLoaded', loadOrders);

// CETTE FONCTION EST APPELÉE QUAND ON CLIQUE SUR LA CLOCHE
window.toggleOrders = async function() {
    // 1. On marque tout comme lu localement
    let hasUnread = false;
    orders.forEach(o => {
        if (o.read === false) {
            o.read = true;
            hasUnread = true;
        }
    });

    // 2. Si on a lu de nouvelles commandes, on synchronise avec npoint.io
    if (hasUnread) {
        try {
            await fetch(ORDERS_DB_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(orders)
            });
        } catch (e) {
            console.error("Erreur synchro 'lu'", e);
        }
    }

    // 3. ON REDIRIGE VERS LA PAGE DÉDIÉE
    window.location.href = "commandes.html";
};



async function deleteReview(id) {
    if (!confirm("Voulez-vous vraiment supprimer cet avis ?")) return;

    const response = await fetch(REVIEWS_DB_URL);
    let reviews = await response.json();

    // On retire l'avis correspondant
    reviews = reviews.filter(r => r.id !== id);

    // Mise à jour sur npoint.io
    await fetch(REVIEWS_DB_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviews)
    });

    renderAdminReviews(); // Rafraîchir la liste
}

// Appeler la fonction au chargement de la page
document.addEventListener('DOMContentLoaded', renderAdminReviews);

// notif avis
async function checkNewReviews() {
    const badge = document.getElementById('avis-badge');
    if(!badge) {
        console.error("L'élément 'avis-badge' est introuvable dans le HTML");
        return;
    }

    try {
        // Ajout d'un paramètre date pour éviter que le navigateur ne garde une vieille version en cache
        const response = await fetch("https://api.npoint.io/c03f63a13c7b9fb0b7b3?t=" + Date.now());
        const reviews = await response.json();
        
        // IMPORTANT : Utiliser parseInt pour comparer des nombres, pas du texte
        const lastSeen = parseInt(localStorage.getItem('lastReviewCount') || "0");

        if (reviews.length > lastSeen) {
            badge.style.display = "flex"; // "flex" ou "inline-block"
            badge.innerText = reviews.length - lastSeen; // Optionnel : affiche le nombre de nouveaux avis
        } else {
            badge.style.display = "none";
        }
    } catch (e) { 
        console.log("Erreur check avis:", e); 
    }
}

// Lancer la vérification immédiatement au chargement de la page
document.addEventListener('DOMContentLoaded', () => {
    checkNewReviews();
    // Puis vérifier toutes les 30 secondes
    setInterval(checkNewReviews, 30000);
});




// Appelle cette fonction dans ton DOMContentLoaded
setInterval(checkNewReviews, 30000); // Vérifie toutes les 30s

// Export global
window.saveProduct = saveProduct;
window.prepareEdit = prepareEdit;
window.deleteProduct = deleteProduct;
window.resetForm = resetForm;