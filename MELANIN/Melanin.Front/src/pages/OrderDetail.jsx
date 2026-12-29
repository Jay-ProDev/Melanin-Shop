import { useState, useEffect } from "react";
import { useParams, Link } from "react-router";
import { useAtom } from "jotai";
import { tokenAtom } from "../store";
import { getMyOrder, cancelMyOrder } from "../services/orderService";
import { formatOrderStatus, getOrderStatusStyle } from "../utils/orderStatus";
import { createPaymentSession } from "../services/paymentService";

export default function OrderDetail() {
  const { id } = useParams();
  const [token] = useAtom(tokenAtom);

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    const loadOrder = async () => {
      const result = await getMyOrder(id);
      if (result.success) {
        setOrder(result.data);
      } else {
        setError(result.error);
      }
      setLoading(false);
    };

    loadOrder();
  }, [id, token]);

  if (loading) {
    return (
      <div className="flex justify-center py-28">
        <p className="text-[13px] text-brown-light dark:text-[#777]">
          Chargement...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center py-28 gap-6">
        <p className="text-[13px] text-red-500">{error}</p>
        <Link
          to="/profile"
          className="text-[11px] tracking-[2px] text-brown-light dark:text-[#999] hover:opacity-70"
        >
          RETOUR AU PROFIL
        </Link>
      </div>
    );
  }

  // Format date JJ/MM/AAAA
  const orderDate = new Date(order.createdAt).toLocaleDateString("fr-FR");

  const isPending = order.status === "Pending";
  const isConfirmed = order.status === "Confirmed";
  const isShipped = order.status === "Shipped";

  // Étapes d'une commande dans l'ordre (-1 si annulée)
  const steps = ["Pending", "Confirmed", "Shipped", "Delivered"];
  const currentStep = steps.indexOf(order.status);

  // Textes et icônes affichés au client, dans le même ordre
  const labels = ["Commandée", "Payée", "Expédiée", "Livrée"];
  const icons = ["🛍️", "💳", "📦", "🏠"];

  const handleResumePayment = async () => {
    setActionError("");
    const result = await createPaymentSession(order.id);
    if (!result.success) {
      setActionError(result.error);
      return;
    }
    window.location.href = result.data.url;
  };

  // Annule une commande pas encore payée, puis recharge la commande
  const handleCancel = async () => {
    if (!confirm("Voulez-vous vraiment annuler cette commande ?")) {
      return;
    }
    setActionError("");
    setIsProcessing(true);
    const result = await cancelMyOrder(order.id);
    if (result.success) {
      const reloaded = await getMyOrder(id);
      if (reloaded.success) {
        setOrder(reloaded.data);
      }
    } else {
      setActionError(result.error);
    }
    setIsProcessing(false);
  };

  return (
    <section className="max-w-3xl mx-auto px-6 py-16">
      {/* En-tête */}
      <div className="text-center mb-12">
        <h1 className="text-3xl font-serif tracking-widest uppercase text-brown-dark dark:text-white">
          Commande #{order.id}
        </h1>
      </div>
      {/* Infos en-tête :  date etstatut */}
      <div className="flex justify-center gap-12 mb-12 pb-8 border-b border-beige-dark dark:border-[#2A2A2A]">
        <div className="text-center">
          <p className="text-[11px] tracking-[2px] mb-2 text-brown-light dark:text-[#999]">
            DATE
          </p>
          <p className="font-serif text-[18px] text-brown-dark dark:text-white">
            {orderDate}
          </p>
        </div>
        <div className="text-center">
          <p className="text-[11px] tracking-[2px] mb-2 text-brown-light dark:text-[#999]">
            STATUT
          </p>
          <span
            className={`inline-block text-[11px] tracking-[1px] px-3 py-1 ${getOrderStatusStyle(order.status)}`}
          >
            {formatOrderStatus(order.status).toUpperCase()}
          </span>
        </div>
      </div>

      {/* Suivi de la commande */}
      {currentStep === -1 ? (
        <p className="text-center text-[13px] mb-12 text-red-500">
          Cette commande a été annulée.
        </p>
      ) : (
        <div className="flex items-start mb-12 px-4">
          {steps.map((step, index) => (
            <div key={step} className="flex items-start flex-1 last:flex-none">
              <div className="w-10 flex flex-col items-center gap-2">
                {/* Rond avec l'icône */}
                <span
                  className={`w-10 h-10 rounded-full border-2 flex items-center justify-center text-[18px] ${
                    index <= currentStep
                      ? "border-gold bg-beige dark:border-rose-gold dark:bg-[#1A1A1A]"
                      : "border-beige-dark dark:border-[#2A2A2A] grayscale opacity-40"
                  }`}
                >
                  {icons[index]}
                </span>
                {/* Texte sous le rond */}
                <span
                  className={`text-[10px] tracking-[1px] uppercase whitespace-nowrap ${
                    index === currentStep
                      ? "font-semibold text-brown-dark dark:text-white"
                      : "text-brown-light dark:text-[#777]"
                  }`}
                >
                  {labels[index]}
                </span>
              </div>
              {/* Trait entre les étapes, sauf après la dernière */}
              {index < steps.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mt-5 mx-1 ${
                    index < currentStep
                      ? "bg-gold dark:bg-rose-gold"
                      : "bg-beige-dark dark:bg-[#2A2A2A]"
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Articles */}
      <div className="mb-12">
        <h2 className="font-serif text-[22px] mb-6 text-brown-dark dark:text-white">
          Articles
        </h2>
        <div className="flex flex-col gap-4">
          {order.orderItems.map((item) => (
            <div
              key={item.id}
              className="flex items-start gap-4 pb-4 border-b border-beige-dark dark:border-[#2A2A2A]"
            >
              {/* Image produit */}
              <div className="w-20 h-20 shrink-0 bg-beige dark:bg-[#1A1A1A] flex items-center justify-center overflow-hidden">
                {item.productImageUrl ? (
                  <img
                    src={`${import.meta.env.VITE_API_URL.replace("/api", "")}${item.productImageUrl}`}
                    alt={item.productName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-brown/40 dark:text-rose-gold/40 text-[10px] tracking-[1px]">
                    PHOTO
                  </span>
                )}
              </div>

              {/* Infos produit */}
              <div className="flex-1">
                <p className="text-[14px] text-brown-dark dark:text-white">
                  {item.productName}
                </p>
                <p className="text-[12px] text-brown-light dark:text-[#999] mt-1">
                  Quantité : {item.quantity} × {item.unitPrice.toFixed(2)} €
                </p>
              </div>

              {/* Total ligne */}
              <p className="text-[14px] font-medium text-brown-dark dark:text-white shrink-0">
                {item.totalPrice.toFixed(2)} €
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Adresse de livraison */}
      <div className="mb-12">
        <h2 className="font-serif text-[22px] mb-6 text-brown-dark dark:text-white">
          Adresse de livraison
        </h2>
        <div className="flex flex-col gap-2">
          {order.shippingAddress.fullName && (
            <p className="text-[14px] text-brown-dark dark:text-white">
              {order.shippingAddress.fullName}
            </p>
          )}
          <p className="text-[14px] text-brown-dark dark:text-white">
            {order.shippingAddress.street}
          </p>
          <p className="text-[14px] text-brown-dark dark:text-white">
            {order.shippingAddress.postalCode} {order.shippingAddress.city}
          </p>
          <p className="text-[14px] text-brown-dark dark:text-white">
            {order.shippingAddress.country}
          </p>
          <p className="text-[14px] text-brown-light dark:text-[#999]">
            📞 {order.shippingAddress.phone}
          </p>
        </div>
      </div>
      {/* Total */}
      <div className="flex justify-between items-center mb-12 pt-4 border-t border-beige-dark dark:border-[#2A2A2A]">
        <p className="text-[14px] tracking-[2px] uppercase text-brown-dark dark:text-white">
          Total
        </p>
        <p className="font-serif text-[26px] text-brown-dark dark:text-white">
          {order.totalPrice.toFixed(2)} €
        </p>
      </div>

      {/* Bandeau pour les commandes Pending */}
      {isPending && (
        <div className="mb-8 px-6 py-4 bg-beige dark:bg-[#1A1A1A] border-l-2 border-gold dark:border-rose-gold">
          <p className="text-[13px] text-brown-dark dark:text-white mb-2">
            Cette commande est en attente de paiement.
          </p>
          <p className="text-[12px] text-brown-light dark:text-[#999]">
            Reprenez le paiement pour finaliser votre commande.
          </p>
        </div>
      )}

      {/* Message d'aide : payée mais pas encore expédiée */}
      {isConfirmed && (
        <div className="mb-8 px-6 py-4 bg-beige dark:bg-[#1A1A1A] border-l-2 border-gold dark:border-rose-gold">
          <p className="text-[12px] text-brown-light dark:text-[#999]">
            Pour annuler ou modifier cette commande, contactez notre service
            client.
          </p>
        </div>
      )}

      {/* Message pour une commande expédiée */}
      {isShipped && (
        <div className="mb-8 px-6 py-4 bg-beige dark:bg-[#1A1A1A] border-l-2 border-gold dark:border-rose-gold">
          <p className="text-[12px] text-brown-light dark:text-[#999]">
            Votre colis est en route. Pour toute question, contactez notre service
            client.
          </p>
        </div>
      )}

      {/* Erreur d'action */}
      {actionError && (
        <p className="text-[13px] text-center mb-6 text-red-500">
          {actionError}
        </p>
      )}

      {/* Boutons d'action */}
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        {isPending && (
          <button
            onClick={handleResumePayment}
            disabled={isProcessing}
            className="px-8 py-3 text-[12px] tracking-[2px] text-center font-medium
              text-beige bg-brown hover:bg-brown-dark
              dark:text-[#0A0A0A] dark:bg-rose-gold dark:hover:bg-rose-gold-dark
              disabled:opacity-40 disabled:cursor-not-allowed"
          >
            REPRENDRE LE PAIEMENT
          </button>
        )}
        <Link
          to="/profile"
          className="px-8 py-3 text-[12px] tracking-[2px] text-center font-medium border
            text-brown border-brown hover:bg-beige
            dark:text-rose-gold dark:border-rose-gold dark:hover:bg-[#1A1A1A]"
        >
          RETOUR AU PROFIL
        </Link>
      </div>

      {/* Annulation : seulement si pas encore payée */}
      {isPending && (
        <div className="text-center mt-8">
          <button
            onClick={handleCancel}
            disabled={isProcessing}
            className="text-[12px] text-red-500 underline hover:text-red-600
              disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Annuler cette commande
          </button>
        </div>
      )}
    </section>
  );
}