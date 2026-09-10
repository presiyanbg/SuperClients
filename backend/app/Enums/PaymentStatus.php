<?php

namespace App\Enums;

enum PaymentStatus: string
{
    case Due = 'due';
    case Paid = 'paid';
}
