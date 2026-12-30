"""Draws the sample documents and writes down what is on them.

Run `python -m app.demo.make_samples` after changing a document. Every company, person
and number here is invented.
"""

import io
import json
import math
from dataclasses import dataclass, field

import pymupdf
from PIL import Image, ImageFilter

from app.demo.reader import SAMPLES

WIDTH, HEIGHT = 612, 792
INK, GREY, PALE = (0.13, 0.15, 0.2), (0.45, 0.48, 0.54), (0.95, 0.96, 0.97)
REGULAR, BOLD = "helv", "hebo"
FONTS = {name: pymupdf.Font(name) for name in (REGULAR, BOLD)}
CUSTOMER = ["Atelier Boréal inc.", "1200, rue des Tanneurs", "Québec (Québec) G1K 0A1"]
COLUMNS = ["Description", "Quantité", "Prix unitaire", "Montant"]
GST, QST = 0.05, 0.09975


def money(value: float) -> str:
    return f"{value:,.2f}".replace(",", " ").replace(".", ",") + " $"


def dollars(value: float) -> str:
    return f"${value:,.2f}"


@dataclass
class Sample:
    """A document being drawn, with the values a reader should find on it."""

    document: pymupdf.Document = field(default_factory=pymupdf.open)
    fields: list[dict] = field(default_factory=list)
    rows: list[dict] = field(default_factory=list)

    def __post_init__(self) -> None:
        self.new_page()

    def new_page(self) -> None:
        self.page = self.document.new_page(width=WIDTH, height=HEIGHT)

    def box(self, x: float, y: float, w: float, h: float) -> dict[str, float]:
        return {
            "page": len(self.document),
            "left": round((x - 2) / WIDTH, 4),
            "top": round((y - 2) / HEIGHT, 4),
            "right": round((x + w + 2) / WIDTH, 4),
            "bottom": round((y + h + 2) / HEIGHT, 4),
        }

    def text(self, x, y, text, size=9.5, font=REGULAR, color=INK, right=False) -> dict:
        """Writes one line, `y` being its top. With `right`, `x` is where it ends."""
        width = FONTS[font].text_length(text, size)
        left = x - width if right else x
        self.page.insert_text(
            (left, y + size * 0.8), text, fontsize=size, fontname=font, color=color
        )
        return self.box(left, y, width, size)

    def value(self, name: str, value: str, box: dict, confidence: float) -> None:
        self.fields.append({"name": name, "value": value, "confidence": confidence, "box": box})

    def fill(self, x, y, w, h, color) -> None:
        self.page.draw_rect(pymupdf.Rect(x, y, x + w, y + h), color=None, fill=color)

    def line(self, x1, y, x2, color=GREY, width=0.6) -> None:
        self.page.draw_line((x1, y), (x2, y), color=color, width=width)

    def table(self, y, lines, color, show=money, headers=COLUMNS, bottom=690) -> float:
        """Draws the items, on several pages if needed. Returns the next free position."""
        y = self._table_header(y, color, headers)
        for index, (label, quantity, price) in enumerate(lines):
            if y > bottom:
                self.text(556, 744, "Suite à la page suivante", 8, color=GREY, right=True)
                self.new_page()
                y = self._table_header(56, color, headers)
            amount = round(quantity * price, 2)
            if index % 2:
                self.fill(48, y - 5, 516, 20, PALE)
            self.text(56, y, label)
            self.text(370, y, f"{quantity:g}", right=True)
            self.text(464, y, show(price), right=True)
            self.text(556, y, show(amount), right=True)
            values = [label, f"{quantity:g}", f"{price:.2f}", f"{amount:.2f}"]
            self.rows.append(
                {
                    "cells": [
                        {"column": c, "value": v} for c, v in zip(COLUMNS, values, strict=True)
                    ],
                    "box": self.box(50, y - 3, 512, 16),
                }
            )
            y += 20
        self.line(48, y - 2, 564)
        return y + 12

    def _table_header(self, y, color, headers) -> float:
        self.fill(48, y, 516, 22, color)
        white = (1, 1, 1)
        self.text(56, y + 6, headers[0], font=BOLD, color=white)
        for x, header in zip((370, 464, 556), headers[1:], strict=True):
            self.text(x, y + 6, header, font=BOLD, color=white, right=True)
        return y + 32

    def totals(self, y, lines, labels, color, show=money, scores=(0.98, 0.97, 0.97, 0.99)) -> None:
        subtotal = round(sum(round(q * p, 2) for _, q, p in lines), 2)
        gst, qst = round(subtotal * GST, 2), round(subtotal * QST, 2)
        amounts = [subtotal, gst, qst, round(subtotal + gst + qst, 2)]
        names = ["Sous-total", "TPS", "TVQ", "Total à payer"]
        for index, amount in enumerate(amounts):
            last = index == 3
            if last:
                self.line(380, y - 2, 556, color, 1.2)
                y += 6
            size, font = (12, BOLD) if last else (9.5, REGULAR)
            self.text(380, y, labels[index], size, font)
            box = self.text(556, y, show(amount), size, font, right=True)
            self.value(names[index], f"{amount:.2f}", box, scores[index])
            y += 18


def papeterie() -> Sample:
    """Classic layout: coloured header, details in a box on the right."""
    s, color = Sample(), (0.05, 0.42, 0.42)
    s.fill(0, 0, WIDTH, 92, color)
    white = (1, 1, 1)
    s.value(
        "Fournisseur",
        "Papeterie du Fleuve",
        s.text(48, 30, "Papeterie du Fleuve", 20, BOLD, white),
        0.99,
    )
    s.text(48, 58, "418, quai Saint-André, Lévis (Québec) G6V 0B2", color=white)
    s.text(564, 32, "FACTURE", 18, BOLD, white, right=True)
    s.text(48, 118, "Facturé à", 8.5, BOLD, GREY)
    for i, line in enumerate(CUSTOMER):
        s.text(48, 132 + i * 14, line)
    details = [
        ("Numéro de facture", "F-20418", "F-20418", 0.99),
        ("Date de facture", "12 novembre 2026", "2026-11-12", 0.98),
        ("Date d'échéance", "12 décembre 2026", "2026-12-12", 0.97),
        ("Numéro de commande", "BC-3307", "BC-3307", 0.96),
        ("Conditions de paiement", "Net 30 jours", "Net 30 jours", 0.95),
    ]
    for i, (name, shown, value, score) in enumerate(details):
        s.text(350, 118 + i * 16, name, 9, color=GREY)
        s.value(name, value, s.text(564, 118 + i * 16, shown, right=True, font=BOLD), score)
    lines = [
        ("Papier multi-usage 8,5 x 11, caisse de 5 000", 6, 54.95),
        ("Classeurs à anneaux 2 po, noir", 24, 6.49),
        ("Stylos à bille bleus, boîte de 50", 4, 18.75),
        ("Chemises suspendues, format légal, boîte de 25", 8, 22.4),
        ("Cartouche de toner noir, haut rendement", 2, 128.0),
    ]
    y = s.table(222, lines, color)
    s.totals(y, lines, ["Sous-total", "TPS (5 %)", "TVQ (9,975 %)", "Total à payer"], color)
    s.text(48, 730, "TPS 00000 0000 RT0001   TVQ 0000000000 TQ0001", 8, color=GREY)
    s.text(
        48, 742, "Merci de votre confiance. facturation@papeterie-du-fleuve.example", 8, color=GREY
    )
    return s


def emballages() -> Sample:
    """Plain layout, total repeated at the top, due date missing on purpose."""
    s, color = Sample(), (0.16, 0.2, 0.32)
    s.value(
        "Fournisseur", "Nordika Emballages", s.text(48, 48, "Nordika Emballages", 16, BOLD), 0.98
    )
    s.text(48, 70, "77, chemin du Portage, Rimouski (Québec) G5L 0C3", color=GREY)
    s.line(48, 92, 564, INK, 1.2)
    for x, name, label, shown, value, score in [
        (48, "Numéro de facture", "Facture no", "NE-7731", "NE-7731", 0.99),
        (190, "Date de facture", "Émise le", "2026-11-19", "2026-11-19", 0.98),
        (332, "Numéro de commande", "Votre commande", "BC-3312", "BC-3312", 0.71),
    ]:
        s.text(x, 108, label, 8.5, color=GREY)
        s.value(name, value, s.text(x, 122, shown, 11, BOLD), score)
    s.text(48, 156, "Client", 8.5, color=GREY)
    for i, line in enumerate(CUSTOMER):
        s.text(48, 170 + i * 14, line)
    lines = [
        ("Boîtes carton ondulé 12 x 12 x 8, paquet de 25", 40, 31.2),
        ("Ruban adhésif transparent 48 mm, caisse de 36", 3, 74.5),
        ("Papier bulle, rouleau de 300 pi", 5, 46.8),
        ("Livraison par palette", 1, 85.0),
    ]
    y = s.table(236, lines, color)
    s.totals(
        y,
        lines,
        ["Sous-total", "TPS", "TVQ", "Montant total"],
        color,
        scores=(0.97, 0.94, 0.93, 0.98),
    )
    s.text(48, 742, "Nordika Emballages, comptes@nordika-emballages.example", 8, color=GREY)
    return s


def freight() -> Sample:
    """Supplier invoice in English, read with the same French template."""
    s, color = Sample(), (0.75, 0.32, 0.1)
    s.fill(48, 44, 6, 44, color)
    s.value(
        "Fournisseur",
        "Larkmoor Freight Ltd.",
        s.text(64, 46, "Larkmoor Freight Ltd.", 17, BOLD),
        0.99,
    )
    s.text(64, 70, "9 Harbour Road, Moncton, New Brunswick E1C 0A5", color=GREY)
    s.text(564, 46, "INVOICE", 17, BOLD, color, right=True)
    details = [
        ("Numéro de facture", "Invoice number", "INV-5520", "INV-5520", 0.99),
        ("Date de facture", "Invoice date", "November 23, 2026", "2026-11-23", 0.98),
        ("Date d'échéance", "Due date", "December 23, 2026", "2026-12-23", 0.98),
        ("Numéro de commande", "Purchase order", "BC-3315", "BC-3315", 0.97),
    ]
    for i, (name, label, shown, value, score) in enumerate(details):
        s.text(350, 116 + i * 16, label, 9, color=GREY)
        s.value(name, value, s.text(564, 116 + i * 16, shown, right=True, font=BOLD), score)
    s.text(48, 116, "Bill to", 8.5, BOLD, GREY)
    for i, line in enumerate(CUSTOMER):
        s.text(48, 130 + i * 14, line)
    lines = [
        ("Quebec City to Moncton, 2 pallets", 2, 212.5),
        ("Moncton to Halifax, 1 pallet", 1, 164.0),
        ("Tail lift delivery", 3, 35.0),
        ("Fuel surcharge", 1, 58.3),
    ]
    headers = ["Description", "Qty", "Unit price", "Amount"]
    y = s.table(206, lines, color, dollars, headers)
    s.totals(y, lines, ["Subtotal", "GST", "QST", "Amount due"], color, dollars)
    s.text(48, 742, "Payment by transfer. billing@larkmoor-freight.example", 8, color=GREY)
    return s


def printer() -> Sample:
    """Long table on two pages."""
    s, color = Sample(), (0.36, 0.2, 0.55)
    s.value(
        "Fournisseur",
        "Imprimerie du Cap-Rouge",
        s.text(48, 46, "Imprimerie du Cap-Rouge", 18, BOLD, color),
        0.99,
    )
    s.text(48, 70, "2051, route du Promontoire, Québec (Québec) G1Y 0D4", color=GREY)
    details = [
        ("Numéro de facture", "IC-9034", "IC-9034", 0.99),
        ("Date de facture", "2 décembre 2026", "2026-12-02", 0.98),
        ("Date d'échéance", "1er janvier 2027", "2027-01-01", 0.93),
        ("Numéro de commande", "BC-3321", "BC-3321", 0.97),
    ]
    for i, (name, shown, value, score) in enumerate(details):
        s.text(350, 46 + i * 16, name, 9, color=GREY)
        s.value(name, value, s.text(564, 46 + i * 16, shown, right=True, font=BOLD), score)
    s.text(48, 92, "Client : " + CUSTOMER[0])
    s.text(48, 106, ", ".join(CUSTOMER[1:]))
    work = [
        "Dépliant trois volets",
        "Affiche 18 x 24",
        "Carte professionnelle",
        "Catalogue 24 pages",
    ]
    seasons = ["printemps", "été", "automne", "hiver", "rentrée", "congrès", "salon du livre"]
    lines = [
        (
            f"{work[i % 4]}, {seasons[i % 7]}",
            [250, 40, 500, 60][i % 4],
            [0.62, 7.85, 0.19, 4.1][i % 4],
        )
        for i in range(34)
    ]
    y = s.table(134, lines, color)
    s.totals(y, lines, ["Sous-total", "TPS (5 %)", "TVQ (9,975 %)", "Total à payer"], color)
    return s


def receipt() -> tuple[bytes, Sample]:
    """Phone photo of a receipt: slightly tilted, uneven light."""
    s = Sample()
    s.value("Commerçant", "Café du Belvédère", s.text(206, 60, "Café du Belvédère", 22, BOLD), 0.98)
    s.text(196, 90, "15, côte de la Falaise, Québec", 13)
    rows = [
        ("Date", "8 décembre 2026", "2026-12-08", 0.96),
        ("Mode de paiement", "Crédit", "Crédit", 0.92),
    ]
    for i, (name, shown, value, score) in enumerate(rows):
        s.text(150, 130 + i * 24, name, 14)
        s.value(name, value, s.text(462, 130 + i * 24, shown, 14, right=True), score)
    s.line(150, 188, 462)
    items = [
        ("Table d'hôte du midi", 3, 24.5),
        ("Café filtre", 3, 3.75),
        ("Tarte au sucre", 2, 7.25),
    ]
    y = 204
    for label, quantity, price in items:
        amount = quantity * price
        s.text(150, y, f"{quantity} x {label}", 14)
        s.text(462, y, money(amount), 14, right=True)
        values = [label, str(quantity), f"{price:.2f}", f"{amount:.2f}"]
        cells = [{"column": c, "value": v} for c, v in zip(COLUMNS, values, strict=True)]
        s.rows.append({"cells": cells, "box": s.box(146, y - 3, 320, 20)})
        y += 28
    s.line(150, y, 462)
    subtotal = sum(q * p for _, q, p in items)
    gst, qst = round(subtotal * GST, 2), round(subtotal * QST, 2)
    for name, amount, score in [
        ("Sous-total", subtotal, 0.95), ("TPS", gst, 0.88), ("TVQ", qst, 0.64),
        ("Total", subtotal + gst + qst, 0.97),
    ]:  # fmt: skip
        y += 26
        font = BOLD if name == "Total" else REGULAR
        s.text(150, y, name, 15, font)
        s.value(name, f"{amount:.2f}", s.text(462, y, money(amount), 15, font, right=True), score)
    s.text(212, y + 50, "Merci et à bientôt", 14)
    return photograph(s, crop=pymupdf.Rect(110, 30, 502, y + 90)), s


def photograph(sample: Sample, crop: pymupdf.Rect, angle: float = 1.6) -> bytes:
    """Turns the page into a photo, and moves the recorded boxes along."""
    pixmap = sample.page.get_pixmap(dpi=220, clip=crop)
    paper = Image.frombytes("RGB", (pixmap.width, pixmap.height), pixmap.samples)
    margin = 90
    w, h = paper.width + 2 * margin, paper.height + 2 * margin
    desk = Image.new("RGB", (w, h), (112, 92, 76))
    desk.paste(paper, (margin, margin))
    photo = desk.rotate(angle, Image.Resampling.BICUBIC, fillcolor=(112, 92, 76))
    light = Image.linear_gradient("L").rotate(90).resize((w, h)).point(lambda v: 205 + v // 6)
    photo = Image.composite(photo, Image.new("RGB", (w, h), (40, 34, 30)), light)
    photo = photo.filter(ImageFilter.GaussianBlur(0.7))

    cos, sin = math.cos(math.radians(angle)), math.sin(math.radians(angle))
    scale = pixmap.width / crop.width

    def moved(x: float, y: float) -> tuple[float, float]:
        dx = (x * WIDTH - crop.x0) * scale + margin - w / 2
        dy = (y * HEIGHT - crop.y0) * scale + margin - h / 2
        return (dx * cos + dy * sin + w / 2) / w, (dy * cos - dx * sin + h / 2) / h

    for item in [*sample.fields, *sample.rows]:
        box = item["box"]
        corners = [
            moved(x, y) for x in (box["left"], box["right"]) for y in (box["top"], box["bottom"])
        ]
        xs, ys = zip(*corners, strict=True)
        box.update(
            left=round(min(xs), 4), right=round(max(xs), 4),
            top=round(min(ys), 4), bottom=round(max(ys), 4),
        )  # fmt: skip

    buffer = io.BytesIO()
    photo.save(buffer, "JPEG", quality=82)
    return buffer.getvalue()


def suggestions(names: list[tuple[str, str, str]]) -> dict:
    return {
        "fields": [{"name": n, "type": t, "description": d} for n, t, d in names],
        "table_columns": [
            {"name": "Description", "type": "text", "description": "Article ou service facturé"},
            {"name": "Quantité", "type": "number", "description": "Nombre d'unités"},
            {"name": "Prix unitaire", "type": "currency", "description": "Prix d'une unité"},
            {"name": "Montant", "type": "currency", "description": "Total de la ligne"},
        ],
        "confidence": 0.94,
        "reasoning": "Le document est une facture ou un reçu : les montants, les dates et le "
        "tableau des articles suffisent à l'enregistrer en comptabilité.",
    }


INVOICE_SUGGESTIONS = [
    ("Fournisseur", "text", "Nom de l'entreprise qui facture"),
    ("Numéro de facture", "text", "Numéro attribué par le fournisseur"),
    ("Date de facture", "date", "Date d'émission"),
    ("Date d'échéance", "date", "Date limite de paiement"),
    ("Numéro de commande", "text", "Bon de commande du client"),
    ("Sous-total", "currency", "Montant avant taxes"),
    ("TPS", "currency", "Taxe fédérale"),
    ("TVQ", "currency", "Taxe du Québec"),
    ("Total à payer", "currency", "Montant taxes comprises"),
]
RECEIPT_SUGGESTIONS = [
    ("Commerçant", "text", "Nom du commerce"),
    ("Date", "date", "Date de l'achat"),
    ("Mode de paiement", "text", "Carte, comptant ou autre"),
    ("Sous-total", "currency", "Montant avant taxes"),
    ("TPS", "currency", "Taxe fédérale"),
    ("TVQ", "currency", "Taxe du Québec"),
    ("Total", "currency", "Montant payé"),
]


def main() -> None:
    SAMPLES.mkdir(exist_ok=True)
    readings = {}
    for name, sample in {
        "papeterie-du-fleuve-F-20418.pdf": papeterie(),
        "nordika-emballages-NE-7731.pdf": emballages(),
        "larkmoor-freight-INV-5520.pdf": freight(),
        "imprimerie-du-cap-rouge-IC-9034.pdf": printer(),
    }.items():
        sample.document.set_metadata({})
        (SAMPLES / name).write_bytes(
            sample.document.tobytes(garbage=4, deflate=True, no_new_id=True)
        )
        readings[name] = {
            "DocumentReading": {"fields": sample.fields, "rows": sample.rows},
            "FieldSuggestions": suggestions(INVOICE_SUGGESTIONS),
        }
    photo, sample = receipt()
    name = "recu-cafe-du-belvedere.jpg"
    (SAMPLES / name).write_bytes(photo)
    readings[name] = {
        "DocumentReading": {"fields": sample.fields, "rows": sample.rows},
        "FieldSuggestions": suggestions(RECEIPT_SUGGESTIONS),
    }
    content = json.dumps(readings, ensure_ascii=False, indent=1)
    (SAMPLES / "readings.json").write_text(content + "\n")


if __name__ == "__main__":
    main()
