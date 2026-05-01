import type { ClientWithPets } from "@/domains/clients";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Dog, Cat, ChevronRight } from "lucide-react";

interface ClientTableProps {
    clients: ClientWithPets[];
    onOpenDetails: (client: ClientWithPets) => void;
}

export function ClientTable({ clients, onOpenDetails }: ClientTableProps) {
    return (
        <div className="rounded-xl border border-ink-100 bg-white overflow-hidden">
            <Table>
                <TableHeader>
                    <TableRow className="bg-ink-50/50 hover:bg-ink-50/50">
                        <TableHead className="font-semibold text-ink-600">Cliente</TableHead>
                        <TableHead className="font-semibold text-ink-600">Contato</TableHead>
                        <TableHead className="font-semibold text-ink-600">Pets</TableHead>
                        <TableHead className="font-semibold text-ink-600 text-right">Última visita</TableHead>
                        <TableHead className="w-10"></TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {clients.map((client) => {
                        const initials = client.full_name
                            .split(" ")
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join("")
                            .toUpperCase();

                        const hasDogs = client.pets.some((p) => p.species === "dog");
                        const hasCats = client.pets.some((p) => p.species === "cat");

                        return (
                            <TableRow
                                key={client.id}
                                role="button"
                                tabIndex={0}
                                aria-label={client.full_name}
                                onClick={() => onOpenDetails(client)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        onOpenDetails(client);
                                    }
                                }}
                                className="cursor-pointer hover:bg-ink-50/50 transition-colors"
                            >
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-100 to-brand-200 text-brand-700 font-bold text-xs shrink-0">
                                            {initials}
                                        </div>
                                        <div>
                                            <p className="font-semibold text-ink-900">{client.full_name}</p>
                                            {client.notes && (
                                                <p className="text-xs text-ink-400 truncate max-w-[200px]">{client.notes}</p>
                                            )}
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="text-sm">
                                        <p className="text-ink-800">{client.whatsapp}</p>
                                        {client.email && (
                                            <p className="text-xs text-ink-400 truncate">{client.email}</p>
                                        )}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    {client.pets.length > 0 ? (
                                        <div className="flex items-center gap-2">
                                            <div className="flex items-center gap-1">
                                                {hasDogs && <Dog className="h-4 w-4 text-amber-500" />}
                                                {hasCats && <Cat className="h-4 w-4 text-purple-500" />}
                                            </div>
                                            <span className="text-sm text-ink-700">
                                                {client.pets.length} pet{client.pets.length > 1 ? "s" : ""}
                                            </span>
                                        </div>
                                    ) : (
                                        <span className="text-xs text-ink-400 italic">—</span>
                                    )}
                                </TableCell>
                                <TableCell className="text-right">
                                    {client.last_seen_at ? (
                                        <span className="text-sm text-ink-600">
                                            {new Date(client.last_seen_at).toLocaleDateString("pt-BR", {
                                                day: "2-digit",
                                                month: "short",
                                            })}
                                        </span>
                                    ) : (
                                        <span className="text-xs text-ink-400 italic">—</span>
                                    )}
                                </TableCell>
                                <TableCell>
                                    <ChevronRight className="h-4 w-4 text-ink-300" />
                                </TableCell>
                            </TableRow>
                        );
                    })}
                </TableBody>
            </Table>
        </div>
    );
}
