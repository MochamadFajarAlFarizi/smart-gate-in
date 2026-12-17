<?php

namespace App\Services;

use App\Models\Ticket;
use Barryvdh\DomPDF\Facade\Pdf;
use Barryvdh\DomPDF\PDF as DomPdfDocument;
use chillerlan\QRCode\Common\EccLevel;
use chillerlan\QRCode\Output\QROutputInterface;
use chillerlan\QRCode\QRCode;
use chillerlan\QRCode\QROptions;

class GatePassPdfService
{
    /**
     * Generate a Gate Pass PDF document containing cargo metadata and a PNG QR Code.
     */
    public function generate(Ticket $ticket): DomPdfDocument
    {
        $qrOptions = new QROptions([
            'outputType' => QROutputInterface::GDIMAGE_PNG,
            'eccLevel' => EccLevel::M,
            'scale' => 8,
            'outputBase64' => true,
            'imageTransparent' => false,
        ]);

        $qrCodeDataUri = (new QRCode($qrOptions))->render($ticket->ticket_code);

        return Pdf::loadView('pdf.gate-pass', [
            'ticket' => $ticket,
            'qrCodeDataUri' => $qrCodeDataUri,
            'generatedAt' => now()->format('d M Y H:i:s T'),
        ])->setPaper('a5', 'portrait');
    }
}
