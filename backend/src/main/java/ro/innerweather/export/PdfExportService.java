package ro.innerweather.export;

import com.itextpdf.io.font.PdfEncodings;
import com.itextpdf.kernel.font.PdfFont;
import com.itextpdf.kernel.font.PdfFontFactory;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import ro.innerweather.checkin.CheckIn;
import ro.innerweather.checkin.CheckInRepository;
import ro.innerweather.insights.InsightsService;
import ro.innerweather.insights.InsightsSummary;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PdfExportService {

    // orele din raport sunt in ora Romaniei, nu in UTC
    private static final DateTimeFormatter FMT =
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm").withZone(ZoneId.of("Europe/Bucharest"));

    // DejaVu Sans (licenta libera, vezi resources/fonts) are diacriticele romanesti; fonturile standard PDF nu le au
    private static final byte[] REGULAR = loadFont("/fonts/DejaVuSans.ttf");
    private static final byte[] BOLD = loadFont("/fonts/DejaVuSans-Bold.ttf");

    private final CheckInRepository checkInRepository;
    private final InsightsService insightsService;

    public byte[] generateReport(UUID userId) {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();

        try (PdfWriter writer = new PdfWriter(baos);
             PdfDocument pdf = new PdfDocument(writer);
             Document doc = new Document(pdf)) {

            // un PdfFont apartine unui singur document, deci se creeaza la fiecare raport
            PdfFont regular = font(REGULAR);
            PdfFont bold = font(BOLD);
            doc.setFont(regular);

            doc.add(new Paragraph("Inner Weather — Raport personal").setFont(bold).setFontSize(18));
            doc.add(new Paragraph("Generat la: " + FMT.format(Instant.now())));
            doc.add(new Paragraph(" "));

            InsightsSummary summary = insightsService.getSummary(userId);
            doc.add(heading("Statistici (ultimele 7 zile)", bold));
            doc.add(new Paragraph("Check-in-uri: " + summary.checkIn().totalCheckIns7d()));
            if (summary.checkIn().avgEnergy7d() != null) {
                doc.add(new Paragraph(String.format("Energie medie: %.2f", summary.checkIn().avgEnergy7d())));
                doc.add(new Paragraph(String.format("Plăcere medie: %.2f", summary.checkIn().avgPleasantness7d())));
            }

            if (summary.latestPhq9() != null) {
                doc.add(new Paragraph(" "));
                doc.add(heading("Ultimul PHQ-9", bold));
                doc.add(new Paragraph("Scor: " + summary.latestPhq9().score() + " — " + summary.latestPhq9().severity()));
            }

            if (summary.latestGad7() != null) {
                doc.add(new Paragraph(" "));
                doc.add(heading("Ultimul GAD-7", bold));
                doc.add(new Paragraph("Scor: " + summary.latestGad7().score() + " — " + summary.latestGad7().severity()));
            }

            doc.add(new Paragraph(" "));
            doc.add(heading("Istoric check-in-uri (cele mai recente 30)", bold));

            Instant now = Instant.now();
            List<CheckIn> checkIns = checkInRepository
                    .findByUserIdAndCheckedInAtBetweenOrderByCheckedInAtAsc(userId, now.minus(30, ChronoUnit.DAYS), now)
                    .reversed().stream().limit(30).toList(); // cele mai noi primele

            if (checkIns.isEmpty()) {
                doc.add(new Paragraph("Niciun check-in în ultimele 30 de zile."));
            } else {
                Table table = new Table(4);
                for (String header : new String[]{"Data", "Energie", "Plăcere", "Emoție"}) {
                    table.addHeaderCell(new Cell().add(new Paragraph(header).setFont(bold)));
                }
                for (CheckIn c : checkIns) {
                    table.addCell(FMT.format(c.getCheckedInAt()));
                    table.addCell(String.format("%.1f", c.getEnergy()));
                    table.addCell(String.format("%.1f", c.getPleasantness()));
                    table.addCell(c.getEmotionLabel() != null ? c.getEmotionLabel() : "-");
                }
                doc.add(table);
            }
        } catch (IOException e) {
            throw new UncheckedIOException("PDF generation failed", e);
        }

        return baos.toByteArray();
    }

    private static Paragraph heading(String text, PdfFont bold) {
        return new Paragraph(text).setFont(bold).setFontSize(14);
    }

    // declara IOException pentru ca unele versiuni iText 7 o arunca la incarcarea fontului
    private static PdfFont font(byte[] program) throws IOException {
        return PdfFontFactory.createFont(program, PdfEncodings.IDENTITY_H,
                PdfFontFactory.EmbeddingStrategy.PREFER_EMBEDDED);
    }

    private static byte[] loadFont(String resource) {
        try (InputStream in = PdfExportService.class.getResourceAsStream(resource)) {
            if (in == null) {
                throw new IllegalStateException("Font not found on classpath: " + resource);
            }
            return in.readAllBytes();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
