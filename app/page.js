"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
const defaultInputs = {
  sellingPrice: 299,
  productCost: 80,
  shippingCost: 35,
  codFee: 15,
  packagingCost: 10,
  advertisingCost: 45,
  returnRate: 20,
  returnedOrderCost: 50,
  ordersPerDay: 30,
};

function calculate(inputs) {
  const {
    sellingPrice,
    productCost,
    shippingCost,
    codFee,
    packagingCost,
    advertisingCost,
    returnRate,
    returnedOrderCost,
    ordersPerDay,
  } = inputs;

  // Daily metrics
  const dailyOrders = ordersPerDay;
  const returnedOrdersDaily = dailyOrders * (returnRate / 100);
  const successfulOrdersDaily = dailyOrders - returnedOrdersDaily;

  // Total Ad Cost across all leads
  const totalAdCostDaily = dailyOrders * advertisingCost;
  // Effective Ad Cost per successful (paid) order
  const effectiveCPA = successfulOrdersDaily > 0 ? totalAdCostDaily / successfulOrdersDaily : 0;

  // Profit on a single successful delivery
  const profitPerOrder =
    sellingPrice - productCost - shippingCost - codFee - packagingCost - effectiveCPA;

  // Loss on a single returned order (no shipping paid, ad cost rolled into effectiveCPA)
  const lossPerReturnedOrder = returnedOrderCost + packagingCost;

  const dailyProfit = (successfulOrdersDaily * profitPerOrder) - (returnedOrdersDaily * lossPerReturnedOrder);
  const weeklyProfit = dailyProfit * 7;

  // Monthly metrics
  const monthlyOrders = dailyOrders * 30;
  const returnedOrdersMonthly = monthlyOrders * (returnRate / 100);
  const successfulOrdersMonthly = monthlyOrders - returnedOrdersMonthly;

  const monthlyRevenue = successfulOrdersMonthly * sellingPrice;
  const returnLoss = returnedOrdersMonthly * lossPerReturnedOrder;
  const monthlyProfit = dailyProfit * 30;
  const profitMargin = monthlyRevenue > 0 ? (monthlyProfit / monthlyRevenue) * 100 : 0;

  // --- Break-Even & Efficiency Metrics ---
  const netDeliveryProfit = sellingPrice - productCost - shippingCost - codFee - packagingCost;
  
  // Max Ad Cost (CPA) per total order
  const maxAdCostPerOrder = (1 - (returnRate / 100)) * netDeliveryProfit - (returnRate / 100) * lossPerReturnedOrder;
  
  // Max Return Rate
  let maxReturnRate = 0;
  if (netDeliveryProfit + lossPerReturnedOrder > 0) {
    maxReturnRate = ((netDeliveryProfit - advertisingCost) / (netDeliveryProfit + lossPerReturnedOrder)) * 100;
  } else {
    // If delivery profit + loss is negative/zero, even 0% returns is bad
    maxReturnRate = -1;
  }
  
  // ROAS (Return on Ad Spend)
  const totalMonthlyAdSpend = monthlyOrders * advertisingCost;
  const roas = totalMonthlyAdSpend > 0 ? (monthlyRevenue / totalMonthlyAdSpend) : 0;

  return {
    profitPerOrder,
    effectiveCPA,
    dailyProfit,
    weeklyProfit,
    monthlyRevenue,
    monthlyProfit,
    returnLoss,
    profitMargin,
    maxAdCostPerOrder,
    maxReturnRate,
    roas,
  };
}

function formatCurrency(val, currency = "MAD") {
  return `${val.toLocaleString("fr-MA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${currency}`;
}

function formatPct(val) {
  return `${val.toFixed(1)}%`;
}

const inputFields = [
  { key: "sellingPrice", label: "Selling Price", icon: "💰", unit: "MAD" },
  { key: "productCost", label: "Product Cost", icon: "📦", unit: "MAD" },
  { key: "shippingCost", label: "Shipping Cost", icon: "🚚", unit: "MAD" },
  { key: "codFee", label: "COD Fee", icon: "🏦", unit: "MAD" },
  { key: "packagingCost", label: "Packaging Cost", icon: "🎁", unit: "MAD" },
  { key: "advertisingCost", label: "Advertising Cost", icon: "📣", unit: "MAD" },
  { key: "returnRate", label: "Return Rate", icon: "↩️", unit: "%" },
  { key: "returnedOrderCost", label: "Return Handling Cost", icon: "🔄", unit: "MAD" },
  { key: "ordersPerDay", label: "Orders Per Day", icon: "📊", unit: "orders" },
];

const simulatorSliders = [
  { key: "returnRate", label: "Return Rate", min: 0, max: 80, step: 1, suffix: "%" },
  { key: "sellingPrice", label: "Selling Price", min: 50, max: 2000, step: 10, suffix: " MAD" },
  { key: "advertisingCost", label: "Advertising Cost", min: 0, max: 500, step: 5, suffix: " MAD" },
  { key: "ordersPerDay", label: "Orders Per Day", min: 1, max: 500, step: 1, suffix: "" },
];

function NumberInput({ field, value, onChange, dark }) {
  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      gap: "6px",
    }}>
      <label style={{
        fontSize: "12px",
        fontWeight: 600,
        letterSpacing: "0.06em",
        textTransform: "uppercase",
        color: dark ? "rgba(180,200,255,0.6)" : "rgba(60,80,120,0.55)",
        display: "flex",
        alignItems: "center",
        gap: "6px",
      }}>
        <span>{field.icon}</span>
        {field.label}
      </label>
      <div style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
      }}>
        <input
          type="number"
          value={value}
          onChange={e => onChange(field.key, parseFloat(e.target.value) || 0)}
          style={{
            width: "100%",
            padding: "10px 44px 10px 14px",
            borderRadius: "10px",
            border: `1.5px solid ${dark ? "rgba(100,140,255,0.2)" : "rgba(80,100,200,0.18)"}`,
            background: dark ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.75)",
            color: dark ? "#e8f0ff" : "#1a2340",
            fontSize: "15px",
            fontWeight: 600,
            fontFamily: "'Sora', sans-serif",
            outline: "none",
            transition: "border-color 0.2s, box-shadow 0.2s",
            boxSizing: "border-box",
          }}
          onFocus={e => {
            e.target.style.borderColor = "#5b8fff";
            e.target.style.boxShadow = "0 0 0 3px rgba(91,143,255,0.15)";
          }}
          onBlur={e => {
            e.target.style.borderColor = dark ? "rgba(100,140,255,0.2)" : "rgba(80,100,200,0.18)";
            e.target.style.boxShadow = "none";
          }}
        />
        <span style={{
          position: "absolute",
          right: "12px",
          fontSize: "11px",
          fontWeight: 700,
          color: dark ? "rgba(150,180,255,0.5)" : "rgba(80,100,180,0.45)",
          pointerEvents: "none",
          letterSpacing: "0.04em",
        }}>{field.unit}</span>
      </div>
    </div>
  );
}

function KPICard({ label, value, sub, accent, dark, isNegative, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      style={{
        background: dark
          ? `linear-gradient(135deg, rgba(${accent || "91,143,255"},0.12) 0%, rgba(20,28,60,0.7) 100%)`
          : `linear-gradient(135deg, rgba(${accent || "91,143,255"},0.08) 0%, rgba(255,255,255,0.85) 100%)`,
        borderRadius: "16px",
        border: `1.5px solid rgba(${accent || "91,143,255"},${dark ? "0.22" : "0.18"})`,
        padding: "20px 22px",
        backdropFilter: "blur(12px)",
        boxShadow: dark
          ? `0 4px 24px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.06)`
          : `0 4px 20px rgba(${accent || "91,143,255"},0.08), inset 0 1px 0 rgba(255,255,255,0.9)`,
        transition: "all 0.3s ease",
      }}
    >
      <div style={{
        fontSize: "11px",
        fontWeight: 700,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color: dark ? "rgba(170,190,255,0.55)" : "rgba(60,80,140,0.5)",
        marginBottom: "8px",
      }}>{label}</div>
      <motion.div
        key={value}
        initial={{ scale: 0.95, opacity: 0.6 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.2 }}
        style={{
          fontSize: "22px",
          fontWeight: 800,
          fontFamily: "'Sora', sans-serif",
          color: isNegative
            ? "#ff5e7e"
            : dark
              ? `rgba(${accent || "130,170,255"},1)`
              : `rgb(${accent || "50,100,220"})`,
          lineHeight: 1.1,
          letterSpacing: "-0.02em",
        }}
      >
        {value}
      </motion.div>
      {sub && (
        <div style={{
          fontSize: "11px",
          marginTop: "4px",
          color: dark ? "rgba(150,180,255,0.4)" : "rgba(80,100,160,0.45)",
          fontWeight: 500,
        }}>{sub}</div>
      )}
    </motion.div>
  );
}

function SliderControl({ slider, value, onChange, dark }) {
  const pct = ((value - slider.min) / (slider.max - slider.min)) * 100;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}>
        <span style={{
          fontSize: "13px",
          fontWeight: 600,
          color: dark ? "rgba(180,200,255,0.8)" : "rgba(40,60,120,0.75)",
        }}>{slider.label}</span>
        <span style={{
          fontSize: "14px",
          fontWeight: 800,
          color: dark ? "#7aadff" : "#2d5fd4",
          fontFamily: "'Sora', sans-serif",
          minWidth: "72px",
          textAlign: "right",
        }}>{value}{slider.suffix}</span>
      </div>
      <div style={{ position: "relative", height: "20px", display: "flex", alignItems: "center" }}>
        <div style={{
          position: "absolute",
          width: "100%",
          height: "6px",
          borderRadius: "99px",
          background: dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
          overflow: "hidden",
        }}>
          <div style={{
            width: `${pct}%`,
            height: "100%",
            background: "linear-gradient(90deg, #4f7fff, #a78bfa)",
            borderRadius: "99px",
            transition: "width 0.1s",
          }} />
        </div>
        <input
          type="range"
          min={slider.min}
          max={slider.max}
          step={slider.step}
          value={value}
          onChange={e => onChange(slider.key, parseFloat(e.target.value))}
          style={{
            position: "absolute",
            width: "100%",
            opacity: 0,
            cursor: "pointer",
            height: "20px",
            margin: 0,
          }}
        />
        <div style={{
          position: "absolute",
          left: `calc(${pct}% - 10px)`,
          width: "20px",
          height: "20px",
          borderRadius: "50%",
          background: "linear-gradient(135deg, #5b8fff, #a78bfa)",
          boxShadow: "0 2px 8px rgba(91,143,255,0.5)",
          pointerEvents: "none",
          transition: "left 0.1s",
        }} />
      </div>
    </div>
  );
}

export default function CODCalculator() {
  const [dark, setDark] = useState(true);
  const [inputs, setInputs] = useState(defaultInputs);
  const [results, setResults] = useState(() => calculate(defaultInputs));

  const handleChange = useCallback((key, val) => {
    setInputs(prev => {
      const next = { ...prev, [key]: val };
      setResults(calculate(next));
      return next;
    });
  }, []);

  useEffect(() => {
    setResults(calculate(inputs));
  }, [inputs]);

  const profitPositive = results.monthlyProfit >= 0;
  const perOrderPositive = results.profitPerOrder >= 0;
  const marginColor = results.profitMargin >= 20 ? "80,200,140" : results.profitMargin >= 0 ? "255,180,50" : "255,80,100";

  const bg = dark
    ? "linear-gradient(135deg, #070d1f 0%, #0d1635 50%, #0a1228 100%)"
    : "linear-gradient(135deg, #eef3ff 0%, #f5f0ff 50%, #eaf4ff 100%)";

  return (
    <div style={{
      minHeight: "100vh",
      background: bg,
      fontFamily: "'Sora', 'DM Sans', sans-serif",
      color: dark ? "#e8f0ff" : "#1a2340",
      transition: "all 0.4s ease",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;600;700;800&family=DM+Sans:wght@400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(91,143,255,0.3); border-radius: 99px; }
        .glass-card {
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
        }
      `}</style>

      {/* Header */}
      <div style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        background: dark ? "rgba(7,13,31,0.85)" : "rgba(238,243,255,0.9)",
        backdropFilter: "blur(20px)",
        borderBottom: `1px solid ${dark ? "rgba(91,143,255,0.1)" : "rgba(91,143,255,0.15)"}`,
        padding: "14px 24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{
            width: "36px",
            height: "36px",
            borderRadius: "10px",
            background: "linear-gradient(135deg, #4f7fff, #a78bfa)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "18px",
            boxShadow: "0 4px 12px rgba(91,143,255,0.4)",
          }}>📦</div>
          <div>
            <div style={{
              fontSize: "18px",
              fontWeight: 800,
              letterSpacing: "-0.03em",
              background: "linear-gradient(90deg, #5b8fff, #a78bfa)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}>COD Profit Calculator</div>
            <div style={{
              fontSize: "10px",
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: dark ? "rgba(150,170,255,0.45)" : "rgba(80,100,180,0.45)",
              marginTop: "1px",
              fontWeight: 600,
            }}>Cash on Delivery · Real-Time Analytics</div>
          </div>
        </div>
        <button
          onClick={() => setDark(d => !d)}
          style={{
            background: dark ? "rgba(91,143,255,0.12)" : "rgba(91,143,255,0.1)",
            border: `1px solid ${dark ? "rgba(91,143,255,0.25)" : "rgba(91,143,255,0.2)"}`,
            borderRadius: "50px",
            padding: "8px 16px",
            cursor: "pointer",
            color: dark ? "#8ab4ff" : "#3d6fd6",
            fontSize: "13px",
            fontWeight: 700,
            fontFamily: "'Sora', sans-serif",
            transition: "all 0.2s",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          {dark ? "☀️ Light" : "🌙 Dark"}
        </button>
      </div>

      {/* Main Content */}
      <div style={{
        maxWidth: "1280px",
        margin: "0 auto",
        padding: "28px 20px 60px",
      }}>

        {/* Quick Stats Banner */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: "12px",
            marginBottom: "28px",
            background: dark ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.6)",
            borderRadius: "18px",
            padding: "16px",
            border: `1px solid ${dark ? "rgba(91,143,255,0.1)" : "rgba(91,143,255,0.12)"}`,
            backdropFilter: "blur(12px)",
          }}
        >
          {[
            { label: "Profit / Order", val: formatCurrency(results.profitPerOrder), pos: perOrderPositive },
            { label: "Daily Profit", val: formatCurrency(results.dailyProfit), pos: results.dailyProfit >= 0 },
            { label: "Monthly Profit", val: formatCurrency(results.monthlyProfit), pos: profitPositive },
            { label: "Profit Margin", val: formatPct(results.profitMargin), pos: results.profitMargin >= 0 },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }} style={{ textAlign: "center" }}>
              <div style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: dark ? "rgba(150,175,255,0.5)" : "rgba(70,90,160,0.5)", marginBottom: "4px" }}>{s.label}</div>
              <motion.div key={s.val} initial={{ scale: 0.9 }} animate={{ scale: 1 }} style={{ fontSize: "20px", fontWeight: 800, color: s.pos ? (dark ? "#7aadff" : "#2d5fd4") : "#ff5e7e", letterSpacing: "-0.02em" }}>{s.val}</motion.div>
            </motion.div>
          ))}
        </motion.div>

        {/* Main Grid */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "minmax(300px, 420px) 1fr",
          gap: "20px",
          alignItems: "start",
        }}>

          {/* LEFT: Inputs */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="glass-card"
            style={{
              background: dark ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.72)",
              borderRadius: "20px",
              border: `1px solid ${dark ? "rgba(91,143,255,0.12)" : "rgba(91,143,255,0.15)"}`,
              padding: "24px",
              boxShadow: dark ? "0 8px 40px rgba(0,0,0,0.3)" : "0 8px 40px rgba(91,143,255,0.1)",
            }}
          >
            <div style={{
              fontSize: "13px",
              fontWeight: 700,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: dark ? "rgba(150,175,255,0.6)" : "rgba(60,80,160,0.55)",
              marginBottom: "18px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}>
              <span style={{ background: "linear-gradient(135deg,#5b8fff,#a78bfa)", borderRadius: "6px", padding: "4px 8px", color: "#fff", fontSize: "10px" }}>INPUTS</span>
              Order Parameters
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {inputFields.map(field => (
                <NumberInput
                  key={field.key}
                  field={field}
                  value={inputs[field.key]}
                  onChange={handleChange}
                  dark={dark}
                />
              ))}
            </div>
          </motion.div>

          {/* RIGHT: Results + Simulator */}
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>

            {/* Results Grid */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="glass-card"
              style={{
                background: dark ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.72)",
                borderRadius: "20px",
                border: `1px solid ${dark ? "rgba(91,143,255,0.12)" : "rgba(91,143,255,0.15)"}`,
                padding: "24px",
                boxShadow: dark ? "0 8px 40px rgba(0,0,0,0.3)" : "0 8px 40px rgba(91,143,255,0.1)",
              }}
            >
              <div style={{
                fontSize: "13px",
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: dark ? "rgba(150,175,255,0.6)" : "rgba(60,80,160,0.55)",
                marginBottom: "18px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}>
                <span style={{ background: "linear-gradient(135deg,#22d3a3,#4f7fff)", borderRadius: "6px", padding: "4px 8px", color: "#fff", fontSize: "10px" }}>RESULTS</span>
                Key Performance Indicators
              </div>
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                gap: "12px",
              }}>
                <KPICard label="Profit Per Order" value={formatCurrency(results.profitPerOrder)} sub="Net after all costs" accent="91,143,255" dark={dark} isNegative={!perOrderPositive} delay={0} />
                <KPICard label="Effective CPA" value={formatCurrency(results.effectiveCPA)} sub="Ad cost per successful order" accent="167,139,250" dark={dark} isNegative={false} delay={0.02} />
                <KPICard label="Daily Profit" value={formatCurrency(results.dailyProfit)} sub={`${inputs.ordersPerDay} orders/day`} accent="80,200,180" dark={dark} isNegative={results.dailyProfit < 0} delay={0.04} />
                <KPICard label="Weekly Profit" value={formatCurrency(results.weeklyProfit)} sub="7-day projection" accent="167,139,250" dark={dark} isNegative={results.weeklyProfit < 0} delay={0.08} />
                <KPICard label="Monthly Profit" value={formatCurrency(results.monthlyProfit)} sub="30-day projection" accent={profitPositive ? "80,200,140" : "255,80,100"} dark={dark} isNegative={!profitPositive} delay={0.12} />
                <KPICard label="Monthly Revenue" value={formatCurrency(results.monthlyRevenue)} sub="Successful orders only" accent="255,180,50" dark={dark} isNegative={false} delay={0.16} />
                <KPICard label="Return Losses" value={formatCurrency(results.returnLoss)} sub={`${(inputs.returnRate)}% return rate`} accent="255,100,120" dark={dark} isNegative={true} delay={0.20} />
                <KPICard label="Profit Margin" value={formatPct(results.profitMargin)} sub={results.profitMargin >= 20 ? "Healthy ✅" : results.profitMargin >= 0 ? "Watch closely ⚠️" : "Losing money ❌"} accent={marginColor} dark={dark} isNegative={results.profitMargin < 0} delay={0.24} />
                
                {/* Break-Even & Efficiency Metrics */}
                <KPICard 
                  label="ROAS" 
                  value={results.roas > 0 ? `${results.roas.toFixed(2)}x` : "N/A"} 
                  sub="Return on Ad Spend" 
                  accent={results.roas >= 3 ? "80,200,140" : results.roas >= 2 ? "255,180,50" : "255,80,100"} 
                  dark={dark} 
                  isNegative={results.roas < 1.5 && results.roas > 0} 
                  delay={0.28} 
                />
                <KPICard 
                  label="Max CPA (Ad Cost)" 
                  value={formatCurrency(results.maxAdCostPerOrder)} 
                  sub="Break-even ad cost" 
                  accent="167,139,250" 
                  dark={dark} 
                  isNegative={results.maxAdCostPerOrder < inputs.advertisingCost} 
                  delay={0.32} 
                />
                <KPICard 
                  label="Max Return Rate" 
                  value={`${results.maxReturnRate.toFixed(1)}%`} 
                  sub="Break-even threshold" 
                  accent="255,100,120" 
                  dark={dark} 
                  isNegative={results.maxReturnRate < inputs.returnRate} 
                  delay={0.36} 
                />
              </div>
            </motion.div>

            {/* Simulator */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="glass-card"
              style={{
                background: dark
                  ? "linear-gradient(135deg, rgba(91,63,255,0.08) 0%, rgba(20,28,60,0.5) 100%)"
                  : "linear-gradient(135deg, rgba(91,143,255,0.06) 0%, rgba(255,255,255,0.85) 100%)",
                borderRadius: "20px",
                border: `1px solid ${dark ? "rgba(167,139,250,0.2)" : "rgba(91,143,255,0.18)"}`,
                padding: "24px",
                boxShadow: dark ? "0 8px 40px rgba(0,0,0,0.25)" : "0 8px 40px rgba(91,143,255,0.08)",
              }}
            >
              <div style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "20px",
              }}>
                <div style={{
                  fontSize: "13px",
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  color: dark ? "rgba(180,160,255,0.7)" : "rgba(80,60,180,0.6)",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}>
                  <span style={{ background: "linear-gradient(135deg,#a78bfa,#f472b6)", borderRadius: "6px", padding: "4px 8px", color: "#fff", fontSize: "10px" }}>SIMULATOR</span>
                  What-If Scenarios
                </div>
                <button
                  onClick={() => setInputs(defaultInputs)}
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    background: "transparent",
                    border: `1px solid ${dark ? "rgba(167,139,250,0.3)" : "rgba(91,143,255,0.25)"}`,
                    borderRadius: "8px",
                    padding: "5px 12px",
                    cursor: "pointer",
                    color: dark ? "rgba(180,160,255,0.7)" : "rgba(80,60,180,0.6)",
                    fontFamily: "'Sora', sans-serif",
                    transition: "all 0.2s",
                  }}
                >↺ Reset</button>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                {simulatorSliders.map(slider => (
                  <SliderControl
                    key={slider.key}
                    slider={slider}
                    value={inputs[slider.key]}
                    onChange={handleChange}
                    dark={dark}
                  />
                ))}
              </div>

              {/* Scenario insight */}
              <motion.div
                key={`${results.profitMargin.toFixed(0)}-${results.monthlyProfit.toFixed(0)}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
                style={{
                  marginTop: "20px",
                  padding: "14px 16px",
                  borderRadius: "12px",
                  background: dark ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.7)",
                  border: `1px solid ${dark ? "rgba(167,139,250,0.15)" : "rgba(91,143,255,0.15)"}`,
                  fontSize: "13px",
                  lineHeight: 1.6,
                  color: dark ? "rgba(180,200,255,0.7)" : "rgba(50,70,140,0.7)",
                }}
              >
                {results.profitMargin >= 25
                  ? `🚀 Strong margin at ${formatPct(results.profitMargin)}. Monthly profit of ${formatCurrency(results.monthlyProfit)} — consider scaling.`
                  : results.profitMargin >= 10
                    ? `⚡ Decent margin at ${formatPct(results.profitMargin)}. Try reducing return rate or ad spend to improve.`
                    : results.profitMargin >= 0
                      ? `⚠️ Thin margin at ${formatPct(results.profitMargin)}. Lower return rate or product cost to grow safely.`
                      : `🔴 Losing money — margin at ${formatPct(results.profitMargin)}. Adjust pricing or reduce COD/ad costs urgently.`}
              </motion.div>
            </motion.div>

          </div>
        </div>

        {/* Formula breakdown */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          style={{
            marginTop: "20px",
            padding: "18px 24px",
            borderRadius: "16px",
            background: dark ? "rgba(255,255,255,0.025)" : "rgba(255,255,255,0.55)",
            border: `1px solid ${dark ? "rgba(91,143,255,0.08)" : "rgba(91,143,255,0.1)"}`,
            display: "flex",
            flexWrap: "wrap",
            gap: "12px 28px",
            fontSize: "11.5px",
            color: dark ? "rgba(150,175,255,0.45)" : "rgba(60,80,160,0.45)",
            fontWeight: 500,
            lineHeight: 1.8,
          }}
        >
          <span>📐 <strong>Profit/Order</strong> = Price − Cost − Shipping − COD Fee − Packaging − Effective CPA</span>
          <span>📣 <strong>Effective CPA</strong> = (Total Orders × Ad Cost) ÷ Successful Orders</span>
          <span>📉 <strong>Return Loss</strong> = Returned Orders × (Return Handling Cost + Packaging)</span>
          <span>📈 <strong>Monthly</strong> = (Successful Orders × Profit/Order) − Return Losses</span>
          <span>💹 <strong>Margin</strong> = Monthly Profit ÷ Monthly Revenue × 100</span>
          <span>🎯 <strong>ROAS</strong> = Monthly Revenue ÷ Total Ad Spend</span>
        </motion.div>

      </div>
    </div>
  );
}
